/**
 * Unturned TextMeshPro Rich Text parser, optimizer, and helper utilities.
 * Safely parses Unturned sign rich text into a structured AST for React rendering
 * (no raw HTML injection).
 */

export const SIGN_CHAR_LIMIT = 200;

// TextMeshPro (used by Unturned signs) only supports these 8 built-in named colors.
// Any other color (such as cyan, pink, lime, etc.) must use a hex code like <#00ffff>.
export const UNTURNED_NAMED_COLORS = {
  black: '#000000',
  blue: '#0000ff',
  green: '#00ff00',
  orange: '#ff8000',
  purple: '#a020f0',
  red: '#ff0000',
  white: '#ffffff',
  yellow: '#ffff00',
};

export const COLOR_SWATCHES = [
  { name: 'White', hex: '#ffffff', named: 'white' },
  { name: 'Black', hex: '#000000', named: 'black' },
  { name: 'Red', hex: '#ef4444', named: 'red' },
  { name: 'Orange', hex: '#f97316', named: 'orange' },
  { name: 'Yellow', hex: '#eab308', named: 'yellow' },
  { name: 'Green', hex: '#22c55e', named: 'green' },
  { name: 'Cyan', hex: '#06b6d4' },
  { name: 'Blue', hex: '#3b82f6', named: 'blue' },
  { name: 'Purple', hex: '#a855f7', named: 'purple' },
  { name: 'Pink', hex: '#ec4899' },
  { name: 'Gold', hex: '#facc15' },
  { name: 'Mint', hex: '#40ffb7' },
];

export const GRADIENT_PRESETS = [
  { name: 'Cable Green', start: '#22c55e', end: '#40ffb7' },
  { name: 'Sunset', start: '#f97316', end: '#ec4899' },
  { name: 'Cyber', start: '#06b6d4', end: '#a855f7' },
  { name: 'Fire', start: '#ef4444', end: '#facc15' },
  { name: 'Ice', start: '#e0f2fe', end: '#3b82f6' },
  { name: 'Gold', start: '#fef08a', end: '#d97706' },
];

export const STYLE_PRESETS = {
  title: { fontSize: '1.6em', fontWeight: '700' },
  h1: { fontSize: '1.45em', fontWeight: '700' },
  h2: { fontSize: '1.25em', fontWeight: '700' },
  h3: { fontSize: '1.1em', fontWeight: '700' },
  quote: { fontStyle: 'italic', opacity: 0.9 },
  normal: {},
};

/**
 * Normalize a color attribute value (named color or hex #RGB, #RGBA, #RRGGBB, #RRGGBBAA).
 */
export function resolveUnturnedColor(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/^["']|["']$/g, '').toLowerCase();
  if (!cleaned) return null;

  if (UNTURNED_NAMED_COLORS[cleaned]) {
    return UNTURNED_NAMED_COLORS[cleaned];
  }

  if (/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(cleaned)) {
    return cleaned;
  }

  return null;
}

/**
 * Parse a hex alpha string like "#80" or "80" into 0..1 opacity.
 */
export function resolveAlpha(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/^["']|["']$/g, '').replace(/^#/, '');
  if (!/^[0-9a-f]{2}$/i.test(cleaned)) return null;
  return parseInt(cleaned, 16) / 255;
}

/**
 * Parse an unturned rich text string into line arrays of styled text runs.
 * Each line has { align, runs: [{ text, style }] }.
 */
export function parseUnturnedRichText(input = '') {
  const normalized = String(input).replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Tokenize into tags and text segments
  const tagRegex = /<(\/?)([a-zA-Z#][a-zA-Z0-9#_-]*)(?:=([^>]*))?>/g;

  const styleStack = [];
  let currentAlpha = null;
  let currentAlign = 'center'; // Unturned signs default to centered text
  let noparse = false;

  const lines = [{ align: currentAlign, runs: [] }];

  const pushText = (text) => {
    if (!text) return;
    const parts = text.split('\n');
    parts.forEach((part, idx) => {
      if (idx > 0) {
        lines.push({ align: currentAlign, runs: [] });
      }
      if (part.length > 0) {
        const computed = computeMergedStyle(styleStack, currentAlpha);
        lines[lines.length - 1].runs.push({
          text: part,
          style: computed,
        });
      }
    });
  };

  let lastIndex = 0;
  let match;

  while ((match = tagRegex.exec(normalized)) !== null) {
    const [fullMatch, slash, rawTagName, rawValue] = match;
    const tagName = rawTagName.toLowerCase();
    const isClosing = slash === '/';

    if (match.index > lastIndex) {
      pushText(normalized.slice(lastIndex, match.index));
    }
    lastIndex = match.index + fullMatch.length;

    // Handle <noparse> ... </noparse>
    if (noparse) {
      if (isClosing && tagName === 'noparse') {
        noparse = false;
      } else {
        pushText(fullMatch);
      }
      continue;
    }

    if (!isClosing && tagName === 'noparse') {
      noparse = true;
      continue;
    }

    // Line break tag
    if (!isClosing && tagName === 'br') {
      lines.push({ align: currentAlign, runs: [] });
      continue;
    }

    // Short-form hex color tag: <#RRGGBB> or <#RRGGBBAA>
    if (!isClosing && tagName.startsWith('#')) {
      const hexColor = resolveUnturnedColor(tagName);
      if (hexColor) {
        styleStack.push({ tag: 'color', color: hexColor });
      } else {
        pushText(fullMatch);
      }
      continue;
    }

    // Alpha tag (TMP alpha doesn't require closing, sets current alpha until reset)
    if (tagName === 'alpha') {
      if (isClosing) {
        currentAlpha = null;
      } else {
        const alphaVal = resolveAlpha(rawValue);
        if (alphaVal !== null) {
          currentAlpha = alphaVal;
        } else {
          pushText(fullMatch);
        }
      }
      continue;
    }

    // Align tag
    if (tagName === 'align') {
      if (isClosing) {
        currentAlign = 'center';
      } else {
        const val = (rawValue || '').trim().replace(/^["']|["']$/g, '').toLowerCase();
        if (['left', 'center', 'right', 'justified', 'justify'].includes(val)) {
          currentAlign = val === 'justified' ? 'justify' : val;
          lines[lines.length - 1].align = currentAlign;
        } else {
          pushText(fullMatch);
        }
      }
      continue;
    }

    // Closing tags
    if (isClosing) {
      const idx = findLastIndex(styleStack, (item) => item.tag === tagName);
      if (idx !== -1) {
        styleStack.splice(idx, 1);
      }
      continue;
    }

    // Opening formatting tags
    switch (tagName) {
      case 'b':
        styleStack.push({ tag: 'b', fontWeight: '700' });
        break;
      case 'i':
        styleStack.push({ tag: 'i', fontStyle: 'italic' });
        break;
      case 'u':
        styleStack.push({ tag: 'u', underline: true });
        break;
      case 's':
        styleStack.push({ tag: 's', strikethrough: true });
        break;
      case 'sub':
        styleStack.push({ tag: 'sub', verticalAlign: 'sub', fontSize: '0.72em' });
        break;
      case 'sup':
        styleStack.push({ tag: 'sup', verticalAlign: 'super', fontSize: '0.72em' });
        break;
      case 'allcaps':
      case 'uppercase':
        styleStack.push({ tag: tagName, textTransform: 'uppercase' });
        break;
      case 'lowercase':
        styleStack.push({ tag: 'lowercase', textTransform: 'lowercase' });
        break;
      case 'smallcaps':
        styleStack.push({ tag: 'smallcaps', fontVariant: 'small-caps' });
        break;
      case 'color': {
        const resolved = resolveUnturnedColor(rawValue);
        if (resolved) {
          styleStack.push({ tag: 'color', color: resolved });
        } else {
          pushText(fullMatch);
        }
        break;
      }
      case 'mark': {
        const resolved = resolveUnturnedColor(rawValue);
        if (resolved) {
          styleStack.push({ tag: 'mark', backgroundColor: resolved });
        } else {
          pushText(fullMatch);
        }
        break;
      }
      case 'rotate': {
        const deg = parseFloat((rawValue || '').trim().replace(/^["']|["']$/g, ''));
        if (!Number.isNaN(deg)) {
          const clamped = Math.min(Math.max(deg, -180), 180);
          styleStack.push({ tag: 'rotate', rotate: clamped });
        } else {
          pushText(fullMatch);
        }
        break;
      }
      case 'cspace': {
        const cleaned = (rawValue || '').trim().replace(/^["']|["']$/g, '');
        if (/^-?\d+(?:\.\d+)?(px|em)?$/i.test(cleaned)) {
          const val = /[a-z]/i.test(cleaned) ? cleaned : `${cleaned}px`;
          styleStack.push({ tag: 'cspace', letterSpacing: val });
        } else {
          pushText(fullMatch);
        }
        break;
      }
      case 'style': {
        const key = (rawValue || '').trim().replace(/^["']|["']$/g, '').toLowerCase();
        if (STYLE_PRESETS[key]) {
          styleStack.push({ tag: 'style', ...STYLE_PRESETS[key] });
        } else {
          pushText(fullMatch);
        }
        break;
      }
      default:
        // Unknown tag: render literally so user sees what Unturned would display
        pushText(fullMatch);
        break;
    }
  }

  if (lastIndex < normalized.length) {
    pushText(normalized.slice(lastIndex));
  }

  return lines;
}

function findLastIndex(arr, predicate) {
  for (let i = arr.length - 1; i >= 0; i -= 1) {
    if (predicate(arr[i])) return i;
  }
  return -1;
}

function computeMergedStyle(stack, alpha) {
  const style = {};
  let underline = false;
  let strikethrough = false;

  for (const entry of stack) {
    if (entry.fontWeight) style.fontWeight = entry.fontWeight;
    if (entry.fontStyle) style.fontStyle = entry.fontStyle;
    if (entry.underline) underline = true;
    if (entry.strikethrough) strikethrough = true;
    if (entry.color) style.color = entry.color;
    if (entry.backgroundColor) style.backgroundColor = entry.backgroundColor;
    if (entry.fontSize) style.fontSize = entry.fontSize;
    if (entry.verticalAlign) style.verticalAlign = entry.verticalAlign;
    if (entry.textTransform) style.textTransform = entry.textTransform;
    if (entry.fontVariant) style.fontVariant = entry.fontVariant;
    if (entry.letterSpacing) style.letterSpacing = entry.letterSpacing;
    if (entry.opacity !== undefined) style.opacity = entry.opacity;
    if (entry.rotate !== undefined) style.rotate = entry.rotate;
  }

  const decorations = [];
  if (underline) decorations.push('underline');
  if (strikethrough) decorations.push('line-through');
  if (decorations.length > 0) {
    style.textDecoration = decorations.join(' ');
  }

  if (alpha !== null && alpha !== undefined) {
    style.opacity = alpha;
  }

  return style;
}

/**
 * Strip all recognized Unturned rich text tags to get plain visible text.
 */
export function stripRichTextTags(input = '') {
  return String(input)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(
      /<\/?(?:b|i|u|s|sub|sup|color|mark|alpha|align|allcaps|uppercase|lowercase|smallcaps|rotate|cspace|style|noparse|#[0-9a-f]{3,8})(?:=[^>]*)?>/gi,
      ''
    );
}

/**
 * Optimize Unturned rich text to save characters toward the 200-char sign limit:
 * - Converts <color=#RRGGBB> to shorter <#RRGGBB>
 * - Removes quotes around attribute values (<color="red"> -> <color=red>)
 * - Removes redundant trailing </color> when immediately followed by another color tag
 */
export function optimizeRichText(input = '') {
  let result = String(input);
  // Remove quotes around tag values
  result = result.replace(/<(color|mark|align|style|alpha|rotate|cspace)=["']([^"']+)["']>/gi, '<$1=$2>');
  // Convert <color=#HEX> to <#HEX>
  result = result.replace(/<color=(#[0-9a-f]{3,8})>/gi, '<$1>');
  // Remove redundant </color> right before a new color tag
  result = result.replace(/<\/color>(?=<(?:#[0-9a-f]{3,8}|color=[^>]+)>)/gi, '');
  return result;
}

/**
 * Parse a 6-digit hex color into { r, g, b }.
 */
export function hexToRgb(hex) {
  const cleaned = String(hex).replace('#', '').trim();
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return { r, g, b };
  }
  if (cleaned.length >= 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return { r, g, b };
  }
  return { r: 255, g: 255, b: 255 };
}

export function rgbToHex(r, g, b) {
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Simulate Unturned's Unity Linear-to-sRGB gamma lift on TextMeshPro sign colors.
 * Unturned treats hex RGB values in linear space and applies the sRGB transfer curve
 * on output, lifting mid-range channels while leaving 00 and FF unchanged.
 */
export function simulateUnturnedColor(hex) {
  if (!hex || typeof hex !== 'string') return hex;
  const cleaned = hex.trim().replace(/^#/, '');

  let r;
  let g;
  let b;
  let alpha = '';

  if (cleaned.length === 3 || cleaned.length === 4) {
    r = parseInt(cleaned[0] + cleaned[0], 16);
    g = parseInt(cleaned[1] + cleaned[1], 16);
    b = parseInt(cleaned[2] + cleaned[2], 16);
    if (cleaned.length === 4) {
      alpha = cleaned[3] + cleaned[3];
    }
  } else if (cleaned.length === 6 || cleaned.length === 8) {
    r = parseInt(cleaned.slice(0, 2), 16);
    g = parseInt(cleaned.slice(2, 4), 16);
    b = parseInt(cleaned.slice(4, 6), 16);
    if (cleaned.length === 8) {
      alpha = cleaned.slice(6, 8);
    }
  } else {
    return hex;
  }

  if ([r, g, b].some((v) => Number.isNaN(v))) return hex;

  const linearToSrgb = (channel255) => {
    const c = channel255 / 255;
    const srgb = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(Math.max(0, Math.min(1, srgb)) * 255);
  };

  return `${rgbToHex(linearToSrgb(r), linearToSrgb(g), linearToSrgb(b))}${alpha}`;
}

/**
 * Generate a per-character Unturned color gradient string.
 * Uses compact <#RRGGBB> tags by default to conserve characters.
 */
export function generateGradientText(text, startHex, endHex, compact = true) {
  const chars = Array.from(String(text));
  const nonSpaceCount = chars.filter((c) => !/\s/.test(c)).length;
  if (nonSpaceCount === 0) return text;

  const start = hexToRgb(startHex);
  const end = hexToRgb(endHex);

  let visibleIdx = 0;
  let output = '';

  for (const ch of chars) {
    if (/\s/.test(ch)) {
      output += ch;
      continue;
    }
    const t = nonSpaceCount === 1 ? 0 : visibleIdx / (nonSpaceCount - 1);
    const hex = rgbToHex(
      start.r + (end.r - start.r) * t,
      start.g + (end.g - start.g) * t,
      start.b + (end.b - start.b) * t
    );
    output += compact ? `<${hex}>${ch}` : `<color=${hex}>${ch}</color>`;
    visibleIdx += 1;
  }

  if (compact) {
    output += '</color>';
  }
  return output;
}

/**
 * Wrap a selection in a textarea with opening and closing tags.
 */
export function wrapSelection(text, selectionStart, selectionEnd, openTag, closeTag = '', placeholder = 'Text') {
  const start = Math.max(0, selectionStart ?? text.length);
  const end = Math.max(start, selectionEnd ?? start);
  const selected = text.slice(start, end);
  const inner = selected.length > 0 ? selected : placeholder;
  const wrapped = `${openTag}${inner}${closeTag}`;
  const nextText = text.slice(0, start) + wrapped + text.slice(end);
  const nextSelectionStart = start + openTag.length;
  const nextSelectionEnd = nextSelectionStart + inner.length;

  return {
    text: nextText,
    selectionStart: nextSelectionStart,
    selectionEnd: nextSelectionEnd,
  };
}
