import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import HeroSection from './HeroSection';
import { galleryImageIds, getGalleryThumbnailSrc } from '../config/galleryImages';

vi.mock('react-slick', () => ({
  default: ({ children, className }) => (
    <div data-testid="mock-slider" className={className}>
      {children}
    </div>
  ),
}));

vi.mock('./ServerBanner', () => ({
  default: () => <div data-testid="mock-server-banner" />,
}));

describe('HeroSection', () => {
  it('renders 5 unique webp gallery images in both hero sliders', () => {
    const { container } = render(<HeroSection />);

    const validWebpUrls = new Set(galleryImageIds.map(getGalleryThumbnailSrc));
    const screenshotImgs = screen.getAllByRole('img', { name: /^Screenshot \d+$/ });

    expect(screenshotImgs).toHaveLength(5);

    const screenshotSrcs = screenshotImgs.map((img) => img.getAttribute('src'));
    expect(new Set(screenshotSrcs).size).toBe(5);
    screenshotSrcs.forEach((src) => {
      expect(validWebpUrls.has(src)).toBe(true);
    });

    const [bgSlider] = container.querySelectorAll('[data-testid="mock-slider"]');
    const bgSlides = Array.from(bgSlider.children);
    expect(bgSlides).toHaveLength(5);

    const bgUrls = bgSlides.map((slide) => {
      const match = slide.style.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/);
      return match ? match[1] : null;
    });
    expect(bgUrls).toEqual(screenshotSrcs);
  });
});
