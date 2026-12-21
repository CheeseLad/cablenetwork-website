import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import { describe, test, expect, vi, afterEach } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import RequireAuth from './RequireAuth';

describe('RequireAuth', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test('redirects unauthenticated visitors on /dashboard/* straight to Steam OpenID', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ authenticated: false, user: null }),
    });
    const redirect = vi.fn();

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard/overview']}>
          <Routes>
            <Route path="/dashboard" element={<RequireAuth redirect={redirect} />}>
              <Route path="overview" element={<div>Protected Overview</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(redirect).toHaveBeenCalledTimes(1);
    });

    const url = new URL(redirect.mock.calls[0][0]);
    expect(url.pathname).toBe('/api/auth/steam');
    expect(url.searchParams.get('returnTo')).toBe('/dashboard/overview');
    expect(screen.queryByText('Protected Overview')).not.toBeInTheDocument();
  });

  test('redirects unauthenticated visitors on arbitrary /dashboard/* subroutes with full returnTo', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ authenticated: false, user: null }),
    });
    const redirect = vi.fn();

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard/settings?tab=security']}>
          <Routes>
            <Route path="/dashboard" element={<RequireAuth redirect={redirect} />}>
              <Route path="*" element={<div>Protected Subroute</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(redirect).toHaveBeenCalledTimes(1);
    });

    const url = new URL(redirect.mock.calls[0][0]);
    expect(url.searchParams.get('returnTo')).toBe('/dashboard/settings?tab=security');
    expect(screen.queryByText('Protected Subroute')).not.toBeInTheDocument();
  });

  test('renders protected /dashboard/* content when authenticated', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        authenticated: true,
        user: { steamId: '76561198000000001', personaName: 'TestUser' },
      }),
    });
    const redirect = vi.fn();

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard/overview']}>
          <Routes>
            <Route path="/dashboard" element={<RequireAuth redirect={redirect} />}>
              <Route path="overview" element={<div>Protected Overview</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('Protected Overview')).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });

  test('redirects base /dashboard to /dashboard/overview before redirecting to Steam', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ authenticated: false, user: null }),
    });
    const redirect = vi.fn();

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/dashboard" element={<Navigate to="/dashboard/overview" replace />} />
            <Route path="/dashboard" element={<RequireAuth redirect={redirect} />}>
              <Route path="overview" element={<div>Protected Overview</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(redirect).toHaveBeenCalledTimes(1);
    });

    const url = new URL(redirect.mock.calls[0][0]);
    expect(url.searchParams.get('returnTo')).toBe('/dashboard/overview');
  });

  test('shows error state with Retry instead of redirecting when auth check fails', async () => {
    const user = userEvent.setup();
    global.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => ({ error: 'Too many session check requests.' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          authenticated: true,
          user: { steamId: '76561198000000001', personaName: 'TestUser' },
        }),
      });
    const redirect = vi.fn();

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard/overview']}>
          <Routes>
            <Route path="/dashboard" element={<RequireAuth redirect={redirect} />}>
              <Route path="overview" element={<div>Protected Overview</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/Too many session check requests/i)).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Protected Overview')).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });
});
