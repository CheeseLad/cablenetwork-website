import React from 'react';
import { describe, test, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Gallery from './Gallery';

describe('Gallery', () => {
  test('renders WebP thumbnails in the grid and full-quality PNGs in the lightbox', () => {
    render(<Gallery />);

    const gridImages = screen.getAllByAltText(/^Server gallery screenshot \d+$/);
    expect(gridImages.length).toBe(20);
    for (const img of gridImages) {
      expect(img.getAttribute('src')).toMatch(/^\/gallery\/thumbs\/\d+\.webp$/);
    }

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(gridImages[0].closest('button'));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const fullImage = screen.getByAltText('Full size server gallery screenshot 1');
    expect(fullImage).toHaveAttribute('src', '/gallery/1.png');

    const downloadLink = screen.getByRole('link', { name: 'Download full-quality image' });
    expect(downloadLink).toHaveAttribute('href', '/gallery/1.png');
    expect(downloadLink).toHaveAttribute('download', 'gallery-1.png');

    fireEvent.click(screen.getByRole('button', { name: 'Next image' }));
    const nextFullImage = screen.getByAltText('Full size server gallery screenshot 2');
    expect(nextFullImage).toHaveAttribute('src', '/gallery/3.png');
    expect(screen.getByRole('link', { name: 'Download full-quality image' })).toHaveAttribute(
      'href',
      '/gallery/3.png'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Close gallery lightbox' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
