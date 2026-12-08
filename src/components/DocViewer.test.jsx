import React from 'react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DocViewer from './DocViewer';
import { slugifyHeading, findElementByHash } from '../utils/markdownAnchors';
import * as markdownDocs from '../utils/markdownDocs';
import { resolveMarkdownImageUrl, getMarkdownImageUrls } from '../utils/markdownDocs';

describe('markdownAnchors', () => {
  test('slugifies GitHub-style headings accurately', () => {
    expect(slugifyHeading('Vehicles (189)')).toBe('vehicles-189');
    expect(slugifyHeading('Guns & Ammo')).toBe('guns--ammo');
    expect(slugifyHeading('2.1. General Rules')).toBe('21-general-rules');
    expect(slugifyHeading('My_Section')).toBe('my_section');
  });

  test('findElementByHash matches exact, case-insensitive, and collapsed-hyphen IDs', () => {
    const container = document.createElement('div');
    const heading = document.createElement('h2');
    heading.id = 'guns--ammo';
    container.appendChild(heading);

    expect(findElementByHash('#guns--ammo', container)).toBe(heading);
    expect(findElementByHash('#Guns--Ammo', container)).toBe(heading);
    expect(findElementByHash('#guns-ammo', container)).toBe(heading);
  });
});

describe('DocViewer section anchors', () => {
  const sampleMarkdown = [
    '# Unturned IDs',
    '',
    '- [Jump to Vehicles](#vehicles-189)',
    '- [External Link](https://example.com)',
    '',
    '## Items',
    '',
    '## Vehicles (189)',
    '',
    '## Items',
  ].join('\n');

  let scrollIntoViewMock;

  beforeEach(() => {
    scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;
    vi.spyOn(markdownDocs, 'loadMarkdownDoc').mockResolvedValue(sampleMarkdown);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('assigns unique GitHub-style heading IDs and scrolls to initial URL hash after loading', async () => {
    render(
      <MemoryRouter initialEntries={['/unturned-ids#vehicles-189']}>
        <DocViewer title="Unturned IDs" docUrl="other-info/unturned-ids.md" />
      </MemoryRouter>
    );

    const vehiclesHeading = await screen.findByRole('heading', { name: /Vehicles \(189\)/i });
    expect(vehiclesHeading).toHaveAttribute('id', 'vehicles-189');

    const itemHeadings = screen.getAllByRole('heading', { name: /^Items/i });
    expect(itemHeadings[0]).toHaveAttribute('id', 'items');
    expect(itemHeadings[1]).toHaveAttribute('id', 'items-1');

    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    });
  });

  test('keeps in-page section links in the same tab and scrolls on click while external links open in a new tab', async () => {
    render(
      <MemoryRouter initialEntries={['/unturned-ids']}>
        <DocViewer title="Unturned IDs" docUrl="other-info/unturned-ids.md" />
      </MemoryRouter>
    );

    const tocLink = await screen.findByRole('link', { name: 'Jump to Vehicles' });
    expect(tocLink).toHaveAttribute('href', '#vehicles-189');
    expect(tocLink).not.toHaveAttribute('target', '_blank');

    const externalLink = screen.getByRole('link', { name: 'External Link' });
    expect(externalLink).toHaveAttribute('target', '_blank');

    scrollIntoViewMock.mockClear();
    fireEvent.click(tocLink);
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  test('shows back-to-top button after scrolling down and scrolls smoothly to top on click', async () => {
    const scrollToMock = vi.fn();
    window.scrollTo = scrollToMock;
    Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });

    render(
      <MemoryRouter initialEntries={['/unturned-ids']}>
        <DocViewer title="Unturned IDs" docUrl="other-info/unturned-ids.md" />
      </MemoryRouter>
    );

    await screen.findByRole('heading', { name: /Unturned IDs/i });
    expect(screen.queryByRole('button', { name: /Back to top/i })).not.toBeInTheDocument();

    window.scrollY = 400;
    fireEvent.scroll(window);

    const backToTopButton = await screen.findByRole('button', { name: /Back to top/i });
    fireEvent.click(backToTopButton);

    expect(scrollToMock).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });
});

describe('markdownDocs image resolution', () => {
  const docUrl =
    'https://raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main/crp-info/black-market.md';

  test('resolves relative, parent-relative, repo-root, and GitHub blob image URLs', () => {
    expect(resolveMarkdownImageUrl('./images/map.png', docUrl)).toBe(
      'https://raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main/crp-info/images/map.png'
    );
    expect(resolveMarkdownImageUrl('../images/black-market.png', docUrl)).toBe(
      'https://raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main/images/black-market.png'
    );
    expect(resolveMarkdownImageUrl('/images/black-market.png', docUrl)).toBe(
      'https://raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main/images/black-market.png'
    );
    expect(
      resolveMarkdownImageUrl(
        'https://github.com/CheeseLad/cablenetwork-docs/blob/main/images/black-market.png',
        docUrl
      )
    ).toBe(
      'https://raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main/images/black-market.png'
    );
    expect(resolveMarkdownImageUrl('https://example.com/image.png', docUrl)).toBe(
      'https://example.com/image.png'
    );
  });

  test('provides jsDelivr fallback for cablenetwork-docs raw image URLs', () => {
    expect(getMarkdownImageUrls('../images/black-market.png', docUrl)).toEqual([
      'https://raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main/images/black-market.png',
      'https://cdn.jsdelivr.net/gh/CheeseLad/cablenetwork-docs@main/images/black-market.png',
    ]);
  });

  test('DocViewer renders repo-relative images with resolved raw GitHub URLs and falls back on error', async () => {
    vi.spyOn(markdownDocs, 'loadMarkdownDoc').mockResolvedValue(
      '# Black Market\n\n![Black Market Location](../images/black-market.png)'
    );

    render(
      <MemoryRouter initialEntries={['/black-market']}>
        <DocViewer title="Black Market" docUrl={docUrl} />
      </MemoryRouter>
    );

    const img = await screen.findByRole('img', { name: 'Black Market Location' });
    expect(img).toHaveAttribute(
      'src',
      'https://raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main/images/black-market.png'
    );

    fireEvent.error(img);
    expect(img).toHaveAttribute(
      'src',
      'https://cdn.jsdelivr.net/gh/CheeseLad/cablenetwork-docs@main/images/black-market.png'
    );

    vi.restoreAllMocks();
  });
});
