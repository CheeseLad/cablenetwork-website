import React from 'react';
import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SignGenerator from './SignGenerator';

describe('SignGenerator', () => {
  test('renders title, sign.webp preview image, and editor textarea', () => {
    render(<SignGenerator />);
    expect(screen.getByRole('heading', { name: /Unturned Sign Generator/i })).toBeInTheDocument();
    const img = screen.getByRole('img', { name: /Unturned Sign Preview/i });
    expect(img).toHaveAttribute('src', '/sign.webp');
    expect(screen.getByTestId('sign-preview-text')).toBeInTheDocument();
    expect(screen.getByLabelText(/Sign Text & Rich Text Tags/i)).toBeInTheDocument();
  });

  test('updates live preview when user types formatted text', () => {
    render(<SignGenerator />);
    const textarea = screen.getByLabelText(/Sign Text & Rich Text Tags/i);
    fireEvent.change(textarea, { target: { value: '<#ef4444><b>NO RAIDING</b></color>' } });

    const preview = screen.getByTestId('sign-preview-text');
    expect(preview).toHaveTextContent('NO RAIDING');
  });

  test('shows over-limit alert when text exceeds 200 characters', () => {
    render(<SignGenerator />);
    const textarea = screen.getByLabelText(/Sign Text & Rich Text Tags/i);
    fireEvent.change(textarea, { target: { value: 'A'.repeat(210) } });

    expect(screen.getByRole('alert')).toHaveTextContent(/Over Unturned's 200-character sign limit/i);
  });

  test('copies sign code to clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(<SignGenerator />);
    const textarea = screen.getByLabelText(/Sign Text & Rich Text Tags/i);
    fireEvent.change(textarea, { target: { value: '<#22c55e><b>OPEN</b></color>' } });

    fireEvent.click(screen.getByRole('button', { name: /Copy sign code/i }));
    expect(writeText).toHaveBeenCalledWith('<#22c55e><b>OPEN</b></color>');
    expect(await screen.findByRole('button', { name: /Copied sign code/i })).toBeInTheDocument();
  });

  test('supports Ctrl+Z undo and Ctrl+Y / Ctrl+Shift+Z redo inside textarea', () => {
    render(<SignGenerator />);
    const textarea = screen.getByLabelText(/Sign Text & Rich Text Tags/i);

    fireEvent.change(textarea, { target: { value: 'First' } });
    fireEvent.change(textarea, { target: { value: 'First Second' } });
    expect(textarea.value).toBe('First Second');

    fireEvent.keyDown(textarea, { key: 'z', ctrlKey: true });
    expect(textarea.value).toBe('First');

    fireEvent.keyDown(textarea, { key: 'z', ctrlKey: true });
    expect(textarea.value).toBe('');

    fireEvent.keyDown(textarea, { key: 'y', ctrlKey: true });
    expect(textarea.value).toBe('First');

    fireEvent.keyDown(textarea, { key: 'Z', ctrlKey: true, shiftKey: true });
    expect(textarea.value).toBe('First Second');
  });

  test('inserter functions append sequentially in order at the end of the text box', () => {
    render(<SignGenerator />);
    const textarea = screen.getByLabelText(/Sign Text & Rich Text Tags/i);

    fireEvent.click(screen.getByRole('button', { name: 'Bold' }));
    fireEvent.click(screen.getByRole('button', { name: 'Italic' }));

    expect(textarea.value).toBe('<b>Text</b><i>Text</i>');
  });

  test('prevents accidental rapid double-click on gradient Insert', () => {
    render(<SignGenerator />);
    const textarea = screen.getByLabelText(/Sign Text & Rich Text Tags/i);

    fireEvent.click(screen.getByRole('button', { name: /Gradient/i }));
    const gradientInput = screen.getByLabelText(/Gradient text/i);
    fireEvent.change(gradientInput, { target: { value: 'HI' } });

    const insertBtn = screen.getByRole('button', { name: 'Insert' });
    fireEvent.click(insertBtn);
    fireEvent.click(insertBtn);

    expect(textarea.value).toBe('<#22c55e>H<#40ffb7>I</color>');
  });
});
