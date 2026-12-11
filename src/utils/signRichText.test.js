import { describe, test, expect } from 'vitest';
import {
  parseUnturnedRichText,
  stripRichTextTags,
  optimizeRichText,
  generateGradientText,
  wrapSelection,
  resolveUnturnedColor,
  simulateUnturnedColor,
} from './signRichText';

describe('signRichText utilities', () => {
  test('parses nested formatting tags and compact hex colors', () => {
    const lines = parseUnturnedRichText('<#ff0000><b>Hello</b></color> <i>World</i>');
    expect(lines).toHaveLength(1);
    expect(lines[0].runs).toHaveLength(3);
    expect(lines[0].runs[0]).toEqual({
      text: 'Hello',
      style: { color: '#ff0000', fontWeight: '700' },
    });
    expect(lines[0].runs[1]).toEqual({ text: ' ', style: {} });
    expect(lines[0].runs[2]).toEqual({
      text: 'World',
      style: { fontStyle: 'italic' },
    });
  });

  test('supports alignment, line breaks, mark, and alpha tags while treating unsupported size literally', () => {
    const lines = parseUnturnedRichText(
      '<align=left><mark=#ffff0055>Line 1</mark><br><alpha=#80>Line 2'
    );
    expect(lines).toHaveLength(2);
    expect(lines[0].align).toBe('left');
    expect(lines[0].runs[0].style.backgroundColor).toBe('#ffff0055');
    expect(lines[1].runs[0].style.opacity).toBeCloseTo(128 / 255, 2);

    const sizeLines = parseUnturnedRichText('<size=120%>Big</size>');
    expect(sizeLines[0].runs.map((r) => r.text).join('')).toBe('<size=120%>Big');
  });

  test('respects noparse blocks literally', () => {
    const lines = parseUnturnedRichText('<noparse><b>Raw</b></noparse>');
    expect(lines[0].runs.map((r) => r.text).join('')).toBe('<b>Raw</b>');
    expect(lines[0].runs[0].style.fontWeight).toBeUndefined();
  });

  test('resolves only the 8 Unturned TextMeshPro named colors and hex colors safely', () => {
    expect(resolveUnturnedColor('"red"')).toBe('#ff0000');
    expect(resolveUnturnedColor('#40ffb7')).toBe('#40ffb7');
    expect(resolveUnturnedColor('cyan')).toBeNull();
    expect(resolveUnturnedColor('javascript:alert(1)')).toBeNull();
  });

  test('strips rich text tags cleanly', () => {
    const plain = stripRichTextTags('<#22c55e><b>Shop</b></color><br><i>Open</i>');
    expect(plain).toBe('Shop\nOpen');
  });

  test('optimizes rich text tags to save characters', () => {
    const verbose = '<color="#ff0000">Red</color><color="#00ff00">Green</color>';
    const optimized = optimizeRichText(verbose);
    expect(optimized).toBe('<#ff0000>Red<#00ff00>Green</color>');
    expect(optimized.length).toBeLessThan(verbose.length);
  });

  test('generates compact per-character gradient text', () => {
    const grad = generateGradientText('HI', '#ff0000', '#0000ff', true);
    expect(grad).toBe('<#ff0000>H<#0000ff>I</color>');
  });

  test('simulates Unturned linear-to-sRGB gamma lift while preserving pure channels and alpha', () => {
    expect(simulateUnturnedColor('#ff0000')).toBe('#ff0000');
    expect(simulateUnturnedColor('#ffff00')).toBe('#ffff00');
    expect(simulateUnturnedColor('#ef4444')).toBe('#f88d8d');
    expect(simulateUnturnedColor('#ef444455')).toBe('#f88d8d55');
  });

  test('wraps selected text or inserts placeholder when empty selection', () => {
    const wrapped = wrapSelection('Hello World', 6, 11, '<b>', '</b>');
    expect(wrapped.text).toBe('Hello <b>World</b>');

    const inserted = wrapSelection('Hello ', 6, 6, '<i>', '</i>', 'Text');
    expect(inserted.text).toBe('Hello <i>Text</i>');
  });
});
