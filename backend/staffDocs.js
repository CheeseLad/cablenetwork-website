const express = require('express');
const axios = require('axios');
const { rateLimit } = require('express-rate-limit');
const { parseMarkdownSections, searchSectionEntries } = require('./searchIndex');

const STAFF_DOCS_REPO = 'CheeseLad/cablenetwork-staff-docs';
const STAFF_DOCS_BRANCH = 'main';
const STAFF_DOCS_DIR = 'docs';
const STAFF_DOCS_CACHE_TTL_MS = 5 * 60 * 1000;
const SLUG_REGEX = /^[a-z0-9-]+$/i;

function formatDocTitle(slug) {
  return String(slug || '')
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function buildGithubHeaders(token, accept = 'application/vnd.github+json') {
  return {
    Authorization: `Bearer ${token}`,
    Accept: accept,
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function createStaffDocsRouter({
  requireStaffDocsAccess,
  apiCache,
  logger,
  httpClient = axios,
  getToken = () => process.env.GITHUB_STAFF_DOCS_TOKEN,
  timeoutMs = 10000,
  rateLimitConfig = {},
} = {}) {
  const router = express.Router();

  const staffDocsLimiter = rateLimit({
    windowMs: rateLimitConfig.windowMs ?? 15 * 60 * 1000,
    limit: rateLimitConfig.limit ?? 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many staff docs requests. Please try again later.' },
  });

  async function getStaffDocsListCached(token) {
    const fetchList = async () => {
      const url = `https://api.github.com/repos/${STAFF_DOCS_REPO}/contents/${STAFF_DOCS_DIR}`;
      const response = await httpClient.get(url, {
        params: { ref: STAFF_DOCS_BRANCH },
        headers: buildGithubHeaders(token),
        timeout: timeoutMs,
      });

      const entries = Array.isArray(response.data) ? response.data : [];
      return entries
        .filter(
          (item) =>
            item &&
            item.type === 'file' &&
            /\.md$/i.test(String(item.name || '')) &&
            String(item.name).toLowerCase() !== 'staff-docs.md'
        )
        .map((item) => {
          const slug = item.name.replace(/\.md$/i, '');
          return {
            slug,
            title: formatDocTitle(slug),
            name: item.name,
            path: item.path,
            sha: item.sha,
          };
        })
        .sort((a, b) => {
          if (a.slug === 'staff-guide') return -1;
          if (b.slug === 'staff-guide') return 1;
          return a.title.localeCompare(b.title);
        });
    };

    return apiCache
      ? apiCache.getOrSet('staff-docs:list', fetchList, {
          ttlMs: STAFF_DOCS_CACHE_TTL_MS,
          fallbackToStale: true,
        })
      : fetchList();
  }

  async function getStaffDocContentCached(slug, token) {
    const fetchDoc = async () => {
      const url = `https://api.github.com/repos/${STAFF_DOCS_REPO}/contents/${STAFF_DOCS_DIR}/${slug}.md`;
      const response = await httpClient.get(url, {
        params: { ref: STAFF_DOCS_BRANCH },
        headers: buildGithubHeaders(token, 'application/vnd.github.raw+json'),
        responseType: 'text',
        timeout: timeoutMs,
      });

      return typeof response.data === 'string'
        ? response.data
        : String(response.data ?? '');
    };

    return apiCache
      ? apiCache.getOrSet(`staff-docs:file:${slug.toLowerCase()}`, fetchDoc, {
          ttlMs: STAFF_DOCS_CACHE_TTL_MS,
          fallbackToStale: true,
        })
      : fetchDoc();
  }

  async function getStaffDocsSearchIndex() {
    const token = String(getToken() || '').trim();
    if (!token) {
      return [];
    }

    const buildIndex = async () => {
      const docs = await getStaffDocsListCached(token);
      const sectionLists = await Promise.all(
        docs.map(async (doc) => {
          try {
            const content = await getStaffDocContentCached(doc.slug, token);
            return parseMarkdownSections(content, {
              id: `staff-${doc.slug}`,
              title: doc.title,
              route: `/dashboard/staff-docs/${doc.slug}`,
              category: 'staffDocs',
            });
          } catch (err) {
            logger?.warn?.('Failed to index staff doc', { slug: doc.slug, err });
            return [];
          }
        })
      );
      return sectionLists.flat();
    };

    return apiCache
      ? apiCache.getOrSet('staff-docs:search-index', buildIndex, {
          ttlMs: STAFF_DOCS_CACHE_TTL_MS,
          fallbackToStale: true,
        })
      : buildIndex();
  }

  router.get('/api/staff-docs', staffDocsLimiter, requireStaffDocsAccess, async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');

    const token = String(getToken() || '').trim();
    if (!token) {
      logger?.warn?.('GITHUB_STAFF_DOCS_TOKEN is not configured', {
        requestId: req.requestId,
      });
      res.status(503).json({ error: 'Staff docs integration is not configured.' });
      return;
    }

    try {
      const docs = await getStaffDocsListCached(token);
      res.json({ docs });
    } catch (err) {
      logger?.error?.('Failed to fetch staff docs list from GitHub', {
        requestId: req.requestId,
        upstreamStatus: err?.response?.status || null,
        err,
      });
      res.status(502).json({ error: 'Unable to load staff docs list.' });
    }
  });

  router.get('/api/staff-docs/search', staffDocsLimiter, requireStaffDocsAccess, async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');

    const token = String(getToken() || '').trim();
    if (!token) {
      logger?.warn?.('GITHUB_STAFF_DOCS_TOKEN is not configured', {
        requestId: req.requestId,
      });
      res.status(503).json({ error: 'Staff docs integration is not configured.' });
      return;
    }

    const q = String(req.query.q || '').trim();
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10));

    if (q.length < 2) {
      res.json({ query: q, results: [] });
      return;
    }

    try {
      const entries = await getStaffDocsSearchIndex();
      const results = searchSectionEntries(entries, q, { limit });
      res.json({ query: q, results });
    } catch (err) {
      logger?.error?.('Failed to search staff docs', {
        requestId: req.requestId,
        err,
      });
      res.status(502).json({ error: 'Unable to search staff docs.' });
    }
  });

  router.get('/api/staff-docs/:slug', staffDocsLimiter, requireStaffDocsAccess, async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');

    const token = String(getToken() || '').trim();
    if (!token) {
      logger?.warn?.('GITHUB_STAFF_DOCS_TOKEN is not configured', {
        requestId: req.requestId,
      });
      res.status(503).json({ error: 'Staff docs integration is not configured.' });
      return;
    }

    const slug = String(req.params.slug || '').trim().replace(/\.md$/i, '');
    if (!SLUG_REGEX.test(slug)) {
      res.status(400).json({ error: 'Invalid document slug.' });
      return;
    }

    try {
      const content = await getStaffDocContentCached(slug, token);
      res.json({
        slug,
        title: formatDocTitle(slug),
        content,
      });
    } catch (err) {
      if (err?.response?.status === 404) {
        res.status(404).json({ error: 'Document not found.' });
        return;
      }
      logger?.error?.('Failed to fetch staff doc from GitHub', {
        requestId: req.requestId,
        slug,
        upstreamStatus: err?.response?.status || null,
        err,
      });
      res.status(502).json({ error: 'Unable to load staff document.' });
    }
  });

  return {
    router,
    getStaffDocsSearchIndex,
  };
}

module.exports = {
  STAFF_DOCS_REPO,
  STAFF_DOCS_BRANCH,
  STAFF_DOCS_DIR,
  STAFF_DOCS_CACHE_TTL_MS,
  formatDocTitle,
  createStaffDocsRouter,
};
