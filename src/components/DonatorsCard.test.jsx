import React from 'react';
import { describe, test, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import DonatorsCard from './DonatorsCard';
import { STORE_URL } from '../config/siteConfig';

describe('DonatorsCard', () => {
  test('renders configured donators and store link by default', () => {
    render(<DonatorsCard />);

    expect(screen.getByRole('heading', { name: /Meet Our Donators/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Scrolling list of donators')).toBeInTheDocument();

    expect(screen.getByText(/Support us by donating to our store/i)).toBeInTheDocument();
    const storeLink = screen.getByRole('link', { name: /here!/i });
    expect(storeLink).toHaveAttribute('href', STORE_URL);
  });

  test('renders both string and object donator entries with optional tier badge', () => {
    render(
      <DonatorsCard
        donators={[
          'Alice',
          { name: 'Bob', tier: 'VIP' },
        ]}
      />
    );

    expect(screen.getAllByText('Alice').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Bob').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('VIP').length).toBeGreaterThanOrEqual(1);
  });

  test('renders empty list gracefully when no donators are provided', () => {
    render(<DonatorsCard donators={[]} />);

    expect(screen.getByLabelText('Scrolling list of donators')).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  test('supports grab and drag scrolling on the donators list', () => {
    render(<DonatorsCard donators={['Alice', 'Bob', 'Charlie']} />);

    const marquee = screen.getByLabelText('Scrolling list of donators');
    expect(marquee.className).toContain('cursor-grab');

    fireEvent.pointerDown(marquee, { pointerId: 1, pointerType: 'mouse', button: 0, clientY: 200 });
    expect(marquee.className).toContain('cursor-grabbing');

    fireEvent.pointerMove(marquee, { pointerId: 1, pointerType: 'mouse', clientY: 140 });
    fireEvent.pointerUp(marquee, { pointerId: 1, pointerType: 'mouse', clientY: 140 });

    expect(marquee.className).toContain('cursor-grab');
    expect(marquee.className).not.toContain('cursor-grabbing');
  });
});
