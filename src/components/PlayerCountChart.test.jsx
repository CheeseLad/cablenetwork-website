import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import PlayerCountChart from './PlayerCountChart';

describe('PlayerCountChart', () => {
  it('renders heading and 2-hour averaged SVG chart using default JSON data', () => {
    render(<PlayerCountChart />);

    expect(screen.getByRole('heading', { name: /Player Count History/i })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /2-hour average player count graph over the last 7 days/i })).toBeInTheDocument();
  });

  it('groups samples into 2-hour averages and filters to the last 7 days', () => {
    const sampleData = [
      // Older than 7 days from latest -> should be excluded
      { timestamp: '2026-12-01 10:00:00', players: 90, maxPlayers: 100 },
      // Bucket 1: Dec 13 10:00-12:00 -> avg = (10 + 20) / 2 = 15.0
      { timestamp: '2026-12-13 10:15:00', players: 10, maxPlayers: 100 },
      { timestamp: '2026-12-13 11:45:00', players: 20, maxPlayers: 100 },
      // Bucket 2: Dec 13 12:00-14:00 -> avg = 30.0
      { timestamp: '2026-12-13 12:30:00', players: 30, maxPlayers: 100 },
    ];

    const { container } = render(<PlayerCountChart data={sampleData} />);

    expect(container.querySelectorAll('circle')).toHaveLength(2);
    expect(screen.getByRole('img', { name: /peaking at 30\.0 average players/i })).toBeInTheDocument();
  });

  it('supports configuring intervalHours via prop', () => {
    const sampleData = [
      { timestamp: '2026-12-13 08:15:00', players: 10, maxPlayers: 100 },
      { timestamp: '2026-12-13 10:30:00', players: 20, maxPlayers: 100 },
      { timestamp: '2026-12-13 11:45:00', players: 30, maxPlayers: 100 },
    ];

    const { container } = render(<PlayerCountChart data={sampleData} intervalHours={4} />);

    expect(container.querySelectorAll('circle')).toHaveLength(1);
    expect(screen.getByRole('img', { name: /4-hour average player count graph.*peaking at 20\.0 average players/i })).toBeInTheDocument();
  });

  it('returns null when provided empty data', () => {
    const { container } = render(<PlayerCountChart data={[]} />);
    expect(container.firstChild).toBeNull();
  });
});
