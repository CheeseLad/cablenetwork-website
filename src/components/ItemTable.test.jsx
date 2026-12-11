import React from 'react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ItemTable from './ItemTable';

const SAMPLE_ITEMS = [
  { Id: 15, ItemName: 'Medkit', Selling: 500, Buying: 250 },
  { Id: 363, ItemName: 'Maplestrike', Selling: 2500, Buying: 0 },
  { Id: 67, ItemName: 'Metal Scrap', Selling: 0, Buying: 100 },
  { Id: 999, ItemName: 'Unlisted Relic', Selling: null, Buying: null },
];

describe('ItemTable', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => SAMPLE_ITEMS,
    });
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  test('renders items and filters by buyable, sellable, and both', async () => {
    render(<ItemTable />);

    expect(await screen.findByText('Medkit')).toBeInTheDocument();
    expect(screen.getByText('Maplestrike')).toBeInTheDocument();
    expect(screen.getByText('Metal Scrap')).toBeInTheDocument();
    expect(screen.getByText('Unlisted Relic')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Buyable \(\/buy\)/i }));
    expect(screen.getByText('Medkit')).toBeInTheDocument();
    expect(screen.getByText('Maplestrike')).toBeInTheDocument();
    expect(screen.queryByText('Metal Scrap')).not.toBeInTheDocument();
    expect(screen.queryByText('Unlisted Relic')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sellable \(\/sell\)/i }));
    expect(screen.getByText('Medkit')).toBeInTheDocument();
    expect(screen.getByText('Metal Scrap')).toBeInTheDocument();
    expect(screen.queryByText('Maplestrike')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Buy & Sell/i }));
    expect(screen.getByText('Medkit')).toBeInTheDocument();
    expect(screen.queryByText('Maplestrike')).not.toBeInTheDocument();
    expect(screen.queryByText('Metal Scrap')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getByText('Unlisted Relic')).toBeInTheDocument();
  });

  test('copies /buy and /sell commands to clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(<ItemTable />);
    await screen.findByText('Medkit');

    const buyBtn = screen.getByRole('button', { name: '/buy 15' });
    fireEvent.click(buyBtn);
    expect(writeText).toHaveBeenCalledWith('/buy 15');
    expect(await screen.findByText('Copied!')).toBeInTheDocument();

    const sellBtn = screen.getByRole('button', { name: '/sell 67' });
    fireEvent.click(sellBtn);
    expect(writeText).toHaveBeenCalledWith('/sell 67');
    await waitFor(() => {
      expect(sellBtn).toHaveTextContent('Copied!');
    });

    expect(screen.queryByRole('button', { name: '/sell 363' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '/buy 67' })).not.toBeInTheDocument();
  });

  test('searches items and clears search input', async () => {
    render(<ItemTable />);
    await screen.findByText('Medkit');

    const searchInput = screen.getByLabelText('Search items');
    fireEvent.change(searchInput, { target: { value: 'maple' } });

    expect(screen.getByText('Maplestrike')).toBeInTheDocument();
    expect(screen.queryByText('Medkit')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByText('Medkit')).toBeInTheDocument();
  });

  test('shows error state and retries fetch on failure', async () => {
    global.fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => SAMPLE_ITEMS,
      });

    render(<ItemTable />);

    expect(await screen.findByText(/Failed to load item shop prices/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Try Again/i }));
    await waitFor(() => {
      expect(screen.getByText('Medkit')).toBeInTheDocument();
    });
  });
});
