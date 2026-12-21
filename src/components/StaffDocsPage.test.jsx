import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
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

  test('renders Staff Docs list and markdown content when authorized', async () => {
    global.fetch = vi.fn().mockImplementation(async (url) => {
      const target = String(url);
      if (target.endsWith('/api/staff-docs/access')) {
        return {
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
        };
      }
      if (target.endsWith('/api/staff-docs')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            docs: [
              { slug: 'staff-guide', title: 'Staff Guide', name: 'staff-guide.md' },
              { slug: 'staff-commands', title: 'Staff Commands', name: 'staff-commands.md' },
            ],
          }),
        };
      }
      if (target.endsWith('/api/staff-docs/staff-guide')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            slug: 'staff-guide',
            title: 'Staff Guide',
            content: '# Staff Guide Content\n\nHandle sits fairly.',
          }),
        };
      }
      if (target.endsWith('/api/staff-docs/staff-commands')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            slug: 'staff-commands',
            title: 'Staff Commands',
            content: '# Staff Commands\n\nUse /vanish when moderating.',
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({ error: 'Not found' }) };
    });

    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/dashboard/staff-docs/staff-guide']}>
        <Routes>
          <Route path="/dashboard/staff-docs/:slug" element={<StaffDocsPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Staff Docs' })).toBeInTheDocument();
    expect(await screen.findByText('Handle sits fairly.')).toBeInTheDocument();

    const commandsLink = screen.getByRole('link', { name: 'Staff Commands' });
    await user.click(commandsLink);

    expect(await screen.findByText('Use /vanish when moderating.')).toBeInTheDocument();
  });

  test('searches staff docs from the search bar and navigates to selected result', async () => {
    global.fetch = vi.fn().mockImplementation(async (url) => {
      const target = String(url);
      if (target.endsWith('/api/staff-docs/access')) {
        return {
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
        };
      }
      if (target.endsWith('/api/staff-docs')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            docs: [
              { slug: 'staff-guide', title: 'Staff Guide', name: 'staff-guide.md' },
              { slug: 'staff-commands', title: 'Staff Commands', name: 'staff-commands.md' },
            ],
          }),
        };
      }
      if (target.includes('/api/staff-docs/search')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            query: 'vanish',
            results: [
              {
                id: 'staff-staff-commands#moderation',
                title: 'Staff Commands',
                section: 'Moderation',
                snippet: 'Use /vanish before spectating.',
                url: '/dashboard/staff-docs/staff-commands#moderation',
                category: 'staffDocs',
              },
            ],
          }),
        };
      }
      if (target.endsWith('/api/staff-docs/staff-guide')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            slug: 'staff-guide',
            title: 'Staff Guide',
            content: '# Staff Guide\n\nHandle sits fairly.',
          }),
        };
      }
      if (target.endsWith('/api/staff-docs/staff-commands')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            slug: 'staff-commands',
            title: 'Staff Commands',
            content: '# Staff Commands\n\n## Moderation\n\nUse /vanish before spectating.',
          }),
        };
      }
      return { ok: false, status: 404, json: async () => ({ error: 'Not found' }) };
    });

    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/dashboard/staff-docs/staff-guide']}>
        <Routes>
          <Route path="/dashboard/staff-docs/:slug" element={<StaffDocsPage />} />
        </Routes>
      </MemoryRouter>
    );

    const searchInput = await screen.findByRole('searchbox', { name: 'Search staff docs' });
    await user.type(searchInput, 'vanish');

    const resultBtn = await screen.findByRole('button', { name: /Moderation/i });
    await user.click(resultBtn);

    expect(await screen.findByText('Use /vanish before spectating.')).toBeInTheDocument();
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
