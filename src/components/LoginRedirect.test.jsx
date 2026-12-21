import React from 'react';
import { describe, test, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import LoginRedirect from './LoginRedirect';
import { getSteamLoginUrl } from '../utils/steamAuth';

function renderLoginRoute(initialEntry = '/login', redirect = vi.fn()) {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/login" element={<LoginRedirect redirect={redirect} />} />
          <Route path="/dashboard/overview" element={<div>Dashboard Overview</div>} />
          <Route path="/dashboard/staff-docs/staff-guide" element={<div>Staff Guide</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
  return { redirect };
}

describe('LoginRedirect', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('redirects unauthenticated users to Steam login for /dashboard/overview by default', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ authenticated: false, user: null }),
    });

    const redirect = vi.fn();
    renderLoginRoute('/login', redirect);

    await waitFor(() => {
      expect(redirect).toHaveBeenCalledWith(getSteamLoginUrl('/dashboard/overview'));
    });
    expect(screen.getByText(/Redirecting to Steam/i)).toBeInTheDocument();
  });

  test('respects a safe returnTo query parameter when redirecting to Steam', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ authenticated: false, user: null }),
    });

    const redirect = vi.fn();
    renderLoginRoute('/login?returnTo=%2Fdashboard%2Fstaff-docs%2Fstaff-guide', redirect);

    await waitFor(() => {
      expect(redirect).toHaveBeenCalledWith(
        getSteamLoginUrl('/dashboard/staff-docs/staff-guide')
      );
    });
  });

  test('redirects already authenticated users directly to the dashboard without Steam roundtrip', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        authenticated: true,
        user: { steamId: '76561198000000001', personaName: 'CheeseLad' },
      }),
    });

    const redirect = vi.fn();
    renderLoginRoute('/login', redirect);

    expect(await screen.findByText('Dashboard Overview')).toBeInTheDocument();
    expect(redirect).not.toHaveBeenCalled();
  });
});
