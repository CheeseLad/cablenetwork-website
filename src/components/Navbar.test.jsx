import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, test, expect, vi, afterEach } from 'vitest';
import Navbar from './Navbar';
import RequireAuth from './RequireAuth';
import { ThemeProvider } from '../context/ThemeContext';
import { AuthProvider } from '../context/AuthContext';

const renderNavbar = (initialEntry = '/') =>
  render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Navbar />
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );

describe('Navbar Account dropdown', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test('shows Log in with Steam when not signed in', async () => {
    const user = userEvent.setup();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ authenticated: false, user: null }),
    });

    renderNavbar();

    const accountBtn = screen.getByRole('button', { name: 'Account' });
    await user.hover(accountBtn);

    const loginLink = await screen.findByRole('link', { name: 'Log in with Steam' });
    expect(loginLink).toBeInTheDocument();
    const url = new URL(loginLink.getAttribute('href'));
    expect(url.pathname).toBe('/api/auth/steam');
    expect(url.searchParams.get('returnTo')).toBe('/dashboard/overview');
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Log out' })).not.toBeInTheDocument();
  });

  test('shows Dashboard and Log out when signed in, and logs out on click', async () => {
    const user = userEvent.setup();
    global.fetch = vi.fn().mockImplementation(async (url, options) => {
      if (String(url).endsWith('/api/auth/logout') && options?.method === 'POST') {
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          authenticated: true,
          user: { steamId: '76561198000000001', canAccessStaffDocs: true },
        }),
      };
    });

    renderNavbar();

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });

    const accountBtn = screen.getByRole('button', { name: 'Account' });
    await user.hover(accountBtn);

    expect(await screen.findByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'href',
      '/dashboard/overview'
    );
    const logoutBtn = screen.getByRole('button', { name: 'Log out' });
    expect(logoutBtn).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Log in with Steam' })).not.toBeInTheDocument();

    await user.click(logoutBtn);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/auth\/logout$/),
        expect.objectContaining({ method: 'POST', credentials: 'include' })
      );
    });

    await user.hover(accountBtn);
    expect(await screen.findByRole('link', { name: 'Log in with Steam' })).toBeInTheDocument();
  });

  test('logging out from /dashboard/* navigates home without triggering Steam sign-in redirect', async () => {
    const user = userEvent.setup();
    const redirect = vi.fn();

    global.fetch = vi.fn().mockImplementation(async (url, options) => {
      if (String(url).endsWith('/api/auth/logout') && options?.method === 'POST') {
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          authenticated: true,
          user: { steamId: '76561198000000001', canAccessStaffDocs: true },
        }),
      };
    });

    render(
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={['/dashboard/staff-docs']}>
            <Navbar />
            <Routes>
              <Route path="/" element={<div>Home Page</div>} />
              <Route path="/dashboard" element={<RequireAuth redirect={redirect} />}>
                <Route path="staff-docs" element={<div>Protected Staff Docs</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    expect(await screen.findByText('Protected Staff Docs')).toBeInTheDocument();

    const accountBtn = screen.getByRole('button', { name: 'Account' });
    await user.hover(accountBtn);
    await user.click(await screen.findByRole('button', { name: 'Log out' }));

    expect(await screen.findByText('Home Page')).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });
});
