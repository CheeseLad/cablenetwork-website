import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import PlayerCountChart from './PlayerCountChart';

describe('PlayerCountChart', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches pre-calculated player counts from the backend API and renders UTC labels', async () => {
    const mockPayload = {
      intervalHours: 4,
      peakAverage: 25.5,
      latestTimestamp: Date.UTC(2026, 11, 21, 18, 34, 21),
      points: [
        { time: Date.UTC(2026, 11, 15, 0, 0, 0), players: 12.0, maxPlayers: 100, samples: 240 },
        { time: Date.UTC(2026, 11, 21, 16, 0, 0), players: 25.5, maxPlayers: 100, samples: 150 },
      ],
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => mockPayload,
    });

    const { container } = render(<PlayerCountChart />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Player Count History/i })).toBeInTheDocument();
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/player-counts?intervalHours=4'),
      expect.any(Object)
    );
    expect(container.querySelectorAll('circle')).toHaveLength(2);
    expect(
      screen.getByRole('img', {
        name: /4-hour average player count graph over the last 7 days, peaking at 25\.5 average players/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Dec 15 00:00')).toBeInTheDocument();
    expect(screen.getByText('Dec 21 16:00')).toBeInTheDocument();
  });

  it('renders directly when pre-bucketed data prop is provided', () => {
    const points = [
      { time: Date.UTC(2026, 11, 13, 8, 0, 0), players: 15.0, maxPlayers: 100, samples: 2 },
      { time: Date.UTC(2026, 11, 13, 12, 0, 0), players: 30.0, maxPlayers: 100, samples: 1 },
    ];

    const { container } = render(<PlayerCountChart data={points} intervalHours={4} />);

    expect(container.querySelectorAll('circle')).toHaveLength(2);
    expect(
      screen.getByRole('img', {
        name: /4-hour average player count graph over the last 7 days, peaking at 30\.0 average players/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText('08:00')).toBeInTheDocument();
    expect(screen.getByText('12:00')).toBeInTheDocument();
  });

  it('returns null when provided empty data', () => {
    const { container } = render(<PlayerCountChart data={[]} />);
    expect(container.firstChild).toBeNull();
  });
});
