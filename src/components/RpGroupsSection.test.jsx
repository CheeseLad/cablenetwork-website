import React from 'react';
import { describe, test, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import RpGroupsSection from './RpGroupsSection';

const MULTIPLE_GROUPS = [
  {
    id: 'group-1',
    name: 'The Corleone Family',
    owner: 'Beans',
    purpose: 'Criminal activities and order',
    backstory: 'Originates from Italy.',
    location: 'Kent Town',
    discordUrl: 'https://discord.gg/95ft6GFUAd',
  },
  {
    id: 'group-2',
    name: 'Washington PD',
    owner: 'Chief',
    purpose: 'Keep the peace in Washington',
    backstory: 'Serving the community since 2020.',
    location: 'Seattle',
    discordUrl: 'https://discord.gg/example',
  },
];

describe('RpGroupsSection', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('renders configured official and community RP groups by default', () => {
    render(<RpGroupsSection />);

    expect(screen.getByRole('heading', { name: 'Roleplay Groups' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Seattle Police Department' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Hitman League' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The Corleone Family' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ironclad' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Blind Horizon' })).toBeInTheDocument();

    const applyLink = screen.getByRole('link', { name: /Apply Here/i });
    expect(applyLink).toHaveAttribute('href', 'https://forms.gle/MtWQWpfpgCG3dB8L8');

    const discordLinks = screen.getAllByRole('link', { name: /Join Group Discord/i });
    expect(discordLinks).toHaveLength(4);
    expect(discordLinks[0]).toHaveAttribute('href', 'https://discord.gg/CeHHCVSejm');
    expect(discordLinks[1]).toHaveAttribute('href', 'https://discord.gg/95ft6GFUAd');
    expect(discordLinks[2]).toHaveAttribute('href', 'https://discord.gg/bsNcYNrm3T');
    expect(discordLinks[3]).toHaveAttribute('href', 'https://discord.gg/j8jzmcyucX');
  });

  test('rotates automatically and supports manual navigation with multiple groups', () => {
    vi.useFakeTimers();

    render(<RpGroupsSection groups={MULTIPLE_GROUPS} autoRotateMs={5000} />);

    const tab1 = screen.getByRole('tab', { name: 'Show The Corleone Family' });
    const tab2 = screen.getByRole('tab', { name: 'Show Washington PD' });

    expect(tab1).toHaveAttribute('aria-selected', 'true');
    expect(tab2).toHaveAttribute('aria-selected', 'false');

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(tab1).toHaveAttribute('aria-selected', 'false');
    expect(tab2).toHaveAttribute('aria-selected', 'true');

    const prevButtons = screen.getAllByRole('button', { name: 'Previous RP group' });
    fireEvent.click(prevButtons[0]);

    expect(tab1).toHaveAttribute('aria-selected', 'true');
    expect(tab2).toHaveAttribute('aria-selected', 'false');
  });
});
