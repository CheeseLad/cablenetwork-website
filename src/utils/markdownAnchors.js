/**
 * Converts heading text into a GitHub-compatible URL slug.
 * Matches github-slugger behavior (e.g. "Vehicles (189)" -> "vehicles-189").
 *
 * @param {string} text
 * @returns {string}
 */
export function slugifyHeading(text) {
  if (!text) return '';

  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

/**
 * Recursively extracts plain text from a HAST node.
 *
 * @param {object} node
 * @returns {string}
 */
export function extractHastText(node) {
  if (!node) return '';
  if (node.type === 'text' && typeof node.value === 'string') {
    return node.value;
  }
  if (Array.isArray(node.children)) {
    return node.children.map(extractHastText).join('');
  }
  return '';
}

const HEADING_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

/**
 * Rehype plugin that assigns unique GitHub-style `id` attributes to h1-h6 headings.
 */
export function rehypeHeadingSlugs() {
  return (tree) => {
    const slugCounts = new Map();

    const visit = (node) => {
      if (!node || typeof node !== 'object') return;

      if (node.type === 'element' && HEADING_TAGS.has(node.tagName)) {
        node.properties = node.properties || {};

        if (!node.properties.id) {
          const baseSlug = slugifyHeading(extractHastText(node));
          if (baseSlug) {
            const count = slugCounts.get(baseSlug) || 0;
            slugCounts.set(baseSlug, count + 1);
            node.properties.id = count === 0 ? baseSlug : `${baseSlug}-${count}`;
          }
        }
      }

      if (Array.isArray(node.children)) {
        for (const child of node.children) {
          visit(child);
        }
      }
    };

    visit(tree);
  };
}

/**
 * Finds a DOM element matching a URL hash fragment (with or without leading `#`).
 * Falls back to case-insensitive and collapsed-hyphen matching if an exact match is not found.
 *
 * @param {string} hash
 * @param {Document|HTMLElement} [root=document]
 * @returns {HTMLElement|null}
 */
export function findElementByHash(hash, root = document) {
  if (!hash || !root) return null;

  let target = String(hash).replace(/^#/, '');
  if (!target) return null;

  try {
    target = decodeURIComponent(target);
  } catch {
    // Keep raw target if malformed URI encoding
  }

  if (typeof root.getElementById === 'function') {
    const exact = root.getElementById(target);
    if (exact) return exact;
  }

  const lowerTarget = target.toLowerCase();
  const collapsedTarget = lowerTarget.replace(/-+/g, '-');
  const candidates = root.querySelectorAll('[id]');

  let collapsedMatch = null;
  for (const el of candidates) {
    const elId = el.getAttribute('id');
    if (!elId) continue;
    if (elId === target || elId.toLowerCase() === lowerTarget) {
      return el;
    }
    if (!collapsedMatch && elId.toLowerCase().replace(/-+/g, '-') === collapsedTarget) {
      collapsedMatch = el;
    }
  }

  return collapsedMatch;
}
