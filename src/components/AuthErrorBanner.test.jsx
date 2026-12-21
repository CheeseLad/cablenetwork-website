import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, test, expect } from 'vitest';
import AuthErrorBanner from './AuthErrorBanner';

const LocationDisplay = () => {
  const location = useLocation();
  return <div data-testid="location-search">{location.search}</div>;
};

describe('AuthErrorBanner', () => {
  test('renders nothing when authError query param is absent', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthErrorBanner />
      </MemoryRouter>
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('renders mapped message for known authError codes and removes query param on dismiss', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/?authError=cancelled&tab=info']}>
        <AuthErrorBanner />
        <LocationDisplay />
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/Steam sign-in was cancelled/i);

    await user.click(screen.getByRole('button', { name: /Dismiss authentication error/i }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByTestId('location-search')).toHaveTextContent('?tab=info');
  });

  test('falls back to generic safe message for unknown authError values', () => {
    render(
      <MemoryRouter initialEntries={['/?authError=<script>alert(1)</script>']}>
        <AuthErrorBanner />
      </MemoryRouter>
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/Unable to complete Steam sign-in/i);
    expect(alert).not.toHaveTextContent(/<script>/i);
  });
});
