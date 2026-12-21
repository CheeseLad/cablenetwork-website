import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, test, expect, vi, afterEach } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import StaffDocsPage from './StaffDocsPage';

describe('StaffDocsPage', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test('blocks unauthenticated users (401) and prompts Steam sign-in', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({
        authorized: false,
        authenticated: false,
        error: 'Authentication required',
      }),
    });

    render(
      <MemoryRouter>
        <StaffDocsPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Sign In Required' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Staff Docs' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in through Steam' })).toBeInTheDocument();
  });

  test('blocks authenticated users with unauthorized Steam ID (403)', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({
        authorized: false,
        authenticated: true,
        user: { steamId: '76561198000000000', personaName: 'OtherPlayer' },
        error: 'Forbidden',
      }),
    });

    render(
      <MemoryRouter>
        <StaffDocsPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Access Denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Staff Docs' })).not.toBeInTheDocument();
    expect(screen.getByText(/76561198000000000/)).toBeInTheDocument();
  });

  test('renders Staff Docs heading when backend authorizes Steam ID 76561198000000001', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        authorized: true,
        authenticated: true,
        user: {
          steamId: '76561198000000001',
          personaName: 'AuthorizedStaff',
          canAccessStaffDocs: true,
        },
      }),
    });

    render(
      <MemoryRouter>
        <StaffDocsPage />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Staff Docs' })).toBeInTheDocument();
  });

  test('shows an error alert instead of throwing when Sign Out fails', async () => {
    const user = userEvent.setup();
    global.fetch = vi.fn().mockImplementation(async (url, options) => {
      if (String(url).endsWith('/api/auth/logout') && options?.method === 'POST') {
        return { ok: false, status: 500, json: async () => ({ error: 'Server error' }) };
      }
      if (String(url).endsWith('/api/auth/me')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            authenticated: true,
            user: { steamId: '76561198000000000', personaName: 'OtherPlayer' },
          }),
        };
      }
      return {
        ok: false,
        status: 403,
        json: async () => ({
          authorized: false,
          authenticated: true,
          user: { steamId: '76561198000000000', personaName: 'OtherPlayer' },
          error: 'Forbidden',
        }),
      };
    });

    render(
      <AuthProvider>
        <MemoryRouter>
          <StaffDocsPage />
        </MemoryRouter>
      </AuthProvider>
    );

    const signOutBtn = await screen.findByRole('button', { name: 'Sign Out' });
    await user.click(signOutBtn);

    expect(await screen.findByRole('alert')).toHaveTextContent(/Sign out failed/i);
  });
});
