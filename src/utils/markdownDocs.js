// Cache for loaded markdown documents to prevent redundant network requests
const docCache = new Map();

const GITHUB_RAW_BASE = 'https://raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main/';
const JSDELIVR_BASE = 'https://cdn.jsdelivr.net/gh/CheeseLad/cablenetwork-docs@main/';
const GITHUB_BLOB_PATTERN = /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i;
const GITHUB_RAW_REPO_ROOT_PATTERN = /^(https?:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[^/]+\/)/i;

/**
 * Resolves a markdown image src (relative, repo-root-relative, or GitHub blob URL)
 * to a direct raw image URL based on the current document URL.
 *
 * @param {string} src - Image src attribute from markdown
 * @param {string} [docUrl] - Current markdown document path or URL
 * @returns {string} Resolved image URL
 */
export function resolveMarkdownImageUrl(src, docUrl) {
  if (!src || typeof src !== 'string') return src;

  const trimmed = src.trim();
  if (!trimmed) return src;

  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('//')
  ) {
    return trimmed;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const blobMatch = trimmed.match(GITHUB_BLOB_PATTERN);
    if (blobMatch) {
      const [, owner, repo, branch, filePath] = blobMatch;
      const cleanFilePath = filePath.replace(/\?raw=true$/i, '');
      return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${cleanFilePath}`;
    }
    return trimmed;
  }

  const normalizedDocUrl =
    docUrl && (docUrl.startsWith('http://') || docUrl.startsWith('https://'))
      ? docUrl
      : docUrl
        ? `${GITHUB_RAW_BASE}${docUrl.replace(/^\/+/, '')}`
        : GITHUB_RAW_BASE;

  if (trimmed.startsWith('/')) {
    const repoRootMatch = normalizedDocUrl.match(GITHUB_RAW_REPO_ROOT_PATTERN);
    const repoRoot = repoRootMatch ? repoRootMatch[1] : GITHUB_RAW_BASE;
    return new URL(trimmed.replace(/^\/+/, ''), repoRoot).href;
  }

  return new URL(trimmed, normalizedDocUrl).href;
}

/**
 * Returns candidate URLs for a markdown image (primary raw GitHub URL + jsDelivr mirror if applicable).
 *
 * @param {string} src - Image src attribute from markdown
 * @param {string} [docUrl] - Current markdown document path or URL
 * @returns {string[]} Array of candidate image URLs
 */
export function getMarkdownImageUrls(src, docUrl) {
  const resolved = resolveMarkdownImageUrl(src, docUrl);
  if (!resolved) return [];

  const urls = [resolved];
  const rawMarker = 'raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main/';
  if (resolved.includes(rawMarker)) {
    const relPath = resolved.split(rawMarker)[1];
    urls.push(`${JSDELIVR_BASE}${relPath}`);
  }
  return urls;
}

/**
 * Resolves a doc path or URL into candidate fetch URLs (primary raw GitHub, secondary CDN mirror).
 * @param {string} target - Doc path or full URL
 * @returns {string[]} Array of candidate fetch URLs
 */
export function getMarkdownFetchUrls(target) {
  if (!target || typeof target !== 'string') return [];

  const trimmed = target.trim();

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const urls = [trimmed];
    const rawMarker = 'raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main/';
    if (trimmed.includes(rawMarker)) {
      const relPath = trimmed.split(rawMarker)[1];
      urls.push(`${JSDELIVR_BASE}${relPath}`);
    }
    return urls;
  }

  const cleanPath = trimmed.replace(/^\/+/, '');
  return [
    `${GITHUB_RAW_BASE}${cleanPath}`,
    `${JSDELIVR_BASE}${cleanPath}`
  ];
}

/**
 * Fetches a markdown document from the CheeseLad/cablenetwork-docs repository.
 * Supports in-memory caching and cache-busting when forceRefresh is true.
 *
 * @param {string} docPathOrUrl - Either a relative path (e.g. 'crp-info/commands.md') or full URL
 * @param {boolean} [forceRefresh=false] - Whether to bypass memory and browser caches
 * @returns {Promise<string>} The raw markdown content
 */
export async function loadMarkdownDoc(docPathOrUrl, forceRefresh = false) {
  if (!docPathOrUrl) {
    throw new Error('No document path or URL provided');
  }

  // Return cached result if available and refresh not requested
  if (!forceRefresh && docCache.has(docPathOrUrl)) {
    return docCache.get(docPathOrUrl);
  }

  const urls = getMarkdownFetchUrls(docPathOrUrl);
  let lastError = null;

  for (const url of urls) {
    try {
      const fetchUrl = forceRefresh
        ? `${url}${url.includes('?') ? '&' : '?'}_t=${Date.now()}`
        : url;

      const response = await fetch(fetchUrl, {
        cache: forceRefresh ? 'no-store' : 'default',
        headers: {
          Accept: 'text/plain, text/markdown, */*'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const content = await response.text();
      docCache.set(docPathOrUrl, content);
      return content;
    } catch (err) {
      lastError = err;
      console.warn(`Failed to fetch doc from ${url}:`, err);
    }
  }

  throw lastError || new Error(`Failed to load document: ${docPathOrUrl}`);
}

/**
 * Clear the in-memory document cache.
 */
export function clearDocCache() {
  docCache.clear();
}

