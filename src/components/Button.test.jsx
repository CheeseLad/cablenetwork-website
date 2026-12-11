import React from 'react';
import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Button from './Button';

describe('Button', () => {
  test('renders a native button by default and handles clicks', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click Me</Button>);

    const btn = screen.getByRole('button', { name: 'Click Me' });
    expect(btn).toHaveAttribute('type', 'button');
    expect(btn.className).toContain('bg-green-600');
    expect(btn.className).toContain('py-2 px-4');

    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test('renders an external anchor when href and external are provided', () => {
    render(
      <Button href="https://example.com" external variant="discord">
        Join Discord
      </Button>
    );

    const link = screen.getByRole('link', { name: 'Join Discord' });
    expect(link).toHaveAttribute('href', 'https://example.com');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.className).toContain('bg-[#5865F2]');
  });

  test('renders a router Link when to is provided', () => {
    render(
      <MemoryRouter>
        <Button to="/mods" size="sm">
          View Mods
        </Button>
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: 'View Mods' });
    expect(link).toHaveAttribute('href', '/mods');
    expect(link.className).toContain('py-1.5 px-3');
  });
});
