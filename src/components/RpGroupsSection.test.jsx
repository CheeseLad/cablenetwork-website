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

  test('supports grab and drag to switch between RP groups', () => {
    render(<RpGroupsSection groups={MULTIPLE_GROUPS} autoRotateMs={60000} />);

    const tab1 = screen.getByRole('tab', { name: 'Show The Corleone Family' });
    const tab2 = screen.getByRole('tab', { name: 'Show Washington PD' });
    const card = screen.getByRole('heading', { name: 'The Corleone Family' }).closest('article');

    // Drag left to advance to next group
    fireEvent.pointerDown(card, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 300 });
    fireEvent.pointerMove(card, { pointerId: 1, pointerType: 'mouse', clientX: 200 });
    fireEvent.pointerUp(card, { pointerId: 1, pointerType: 'mouse', clientX: 200 });

    expect(tab1).toHaveAttribute('aria-selected', 'false');
    expect(tab2).toHaveAttribute('aria-selected', 'true');

    // Drag right to go back to previous group
    fireEvent.pointerDown(card, { pointerId: 2, pointerType: 'mouse', button: 0, clientX: 200 });
    fireEvent.pointerMove(card, { pointerId: 2, pointerType: 'mouse', clientX: 300 });
    fireEvent.pointerUp(card, { pointerId: 2, pointerType: 'mouse', clientX: 300 });

    expect(tab1).toHaveAttribute('aria-selected', 'true');
    expect(tab2).toHaveAttribute('aria-selected', 'false');
  });

  test('does not drag when interacting with selectable text inside an RP group card', () => {
    render(<RpGroupsSection groups={MULTIPLE_GROUPS} autoRotateMs={60000} />);

    const tab1 = screen.getByRole('tab', { name: 'Show The Corleone Family' });
    const tab2 = screen.getByRole('tab', { name: 'Show Washington PD' });
    const purposeText = screen.getByText('Criminal activities and order');

    fireEvent.pointerDown(purposeText, { pointerId: 3, pointerType: 'mouse', button: 0, clientX: 300 });
    fireEvent.pointerMove(purposeText, { pointerId: 3, pointerType: 'mouse', clientX: 100 });
    fireEvent.pointerUp(purposeText, { pointerId: 3, pointerType: 'mouse', clientX: 100 });

    expect(tab1).toHaveAttribute('aria-selected', 'true');
    expect(tab2).toHaveAttribute('aria-selected', 'false');
  });
});
