const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const {
  STAFF_DOCS_REPO,
  STAFF_DOCS_BRANCH,
  STAFF_DOCS_DIR,
  formatDocTitle,
  createStaffDocsRouter,
} = require('./staffDocs');

function startTestApp(options = {}) {
  const app = express();
  const requireStaffDocsAccess =
    options.requireStaffDocsAccess ||
    ((req, res, next) => {
      req.authUser = { steamId: '76561198000000001', canAccessStaffDocs: true };
      next();
    });

  const { router } = createStaffDocsRouter({
    requireStaffDocsAccess,
    ...options,
  });
  app.use(router);

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('hardcoded repo constants point to CheeseLad/cablenetwork-staff-docs main/docs', () => {
  assert.equal(STAFF_DOCS_REPO, 'CheeseLad/cablenetwork-staff-docs');
  assert.equal(STAFF_DOCS_BRANCH, 'main');
  assert.equal(STAFF_DOCS_DIR, 'docs');
});

test('formatDocTitle converts kebab-case slugs to readable titles', () => {
  assert.equal(formatDocTitle('staff-sit-guide'), 'Staff Sit Guide');
  assert.equal(formatDocTitle('bypassall-guide'), 'Bypassall Guide');
});

test('GET /api/staff-docs returns 503 when GITHUB_STAFF_DOCS_TOKEN is missing', async () => {
  const { server, baseUrl } = await startTestApp({ getToken: () => '' });
  try {
    const res = await fetch(`${baseUrl}/api/staff-docs`);
    assert.equal(res.status, 503);
    assert.equal(res.headers.get('cache-control'), 'private, no-store');
    const body = await res.json();
    assert.match(body.error, /not configured/i);
  } finally {
    server.close();
  }
});

test('GET /api/staff-docs lists markdown files from private repo with staff-guide first and excludes staff-docs', async () => {
  const calls = [];
  const httpClient = {
    async get(url, config) {
      calls.push({ url, config });
      return {
        data: [
          { type: 'file', name: 'staff-guide.md', path: 'docs/staff-guide.md', sha: 'aaa' },
          { type: 'file', name: 'staff-docs.md', path: 'docs/staff-docs.md', sha: 'bbb' },
          { type: 'file', name: 'bypassall-guide.md', path: 'docs/bypassall-guide.md', sha: 'ccc' },
          { type: 'dir', name: 'images', path: 'docs/images', sha: 'ddd' },
          { type: 'file', name: 'notes.txt', path: 'docs/notes.txt', sha: 'eee' },
        ],
      };
    },
  };

  const { server, baseUrl } = await startTestApp({
    httpClient,
    getToken: () => 'ghp_test_token',
  });

  try {
    const res = await fetch(`${baseUrl}/api/staff-docs`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'private, no-store');
    const body = await res.json();

    assert.deepEqual(
      body.docs.map((d) => d.slug),
      ['staff-guide', 'bypassall-guide']
    );
    assert.equal(
      calls[0].url,
      'https://api.github.com/repos/CheeseLad/cablenetwork-staff-docs/contents/docs'
    );
    assert.equal(calls[0].config.params.ref, 'main');
    assert.equal(calls[0].config.headers.Authorization, 'Bearer ghp_test_token');
  } finally {
    server.close();
  }
});

test('GET /api/staff-docs/:slug returns raw markdown and validates slug', async () => {
  const calls = [];
  const httpClient = {
    async get(url, config) {
      calls.push({ url, config });
      return { data: '# Staff Guide\n\nFollow all rules.' };
    },
  };

  const { server, baseUrl } = await startTestApp({
    httpClient,
    getToken: () => 'ghp_test_token',
  });

  try {
    const okRes = await fetch(`${baseUrl}/api/staff-docs/staff-guide`);
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get('cache-control'), 'private, no-store');
    const okBody = await okRes.json();
    assert.equal(okBody.slug, 'staff-guide');
    assert.equal(okBody.title, 'Staff Guide');
    assert.equal(okBody.content, '# Staff Guide\n\nFollow all rules.');
    assert.equal(
      calls[0].url,
      'https://api.github.com/repos/CheeseLad/cablenetwork-staff-docs/contents/docs/staff-guide.md'
    );
    assert.equal(calls[0].config.headers.Accept, 'application/vnd.github.raw+json');

    const badRes = await fetch(`${baseUrl}/api/staff-docs/..%2Fsecret`);
    assert.equal(badRes.status, 400);
  } finally {
    server.close();
  }
});

test('GET /api/staff-docs/:slug returns 404 when GitHub responds with 404', async () => {
  const httpClient = {
    async get() {
      const err = new Error('Not Found');
      err.response = { status: 404 };
      throw err;
    },
  };

  const { server, baseUrl } = await startTestApp({
    httpClient,
    getToken: () => 'ghp_test_token',
  });

  try {
    const res = await fetch(`${baseUrl}/api/staff-docs/missing-doc`);
    assert.equal(res.status, 404);
  } finally {
    server.close();
  }
});

test('GET /api/staff-docs/search indexes and returns matching staff doc sections', async () => {
  const httpClient = {
    async get(url) {
      if (url.endsWith('/contents/docs')) {
        return {
          data: [
            { type: 'file', name: 'staff-guide.md', path: 'docs/staff-guide.md', sha: '1' },
            { type: 'file', name: 'staff-commands.md', path: 'docs/staff-commands.md', sha: '2' },
          ],
        };
      }
      if (url.endsWith('/staff-guide.md')) {
        return { data: '# Staff Guide\n\n## Handling Sits\n\nAlways stay neutral.' };
      }
      if (url.endsWith('/staff-commands.md')) {
        return { data: '# Staff Commands\n\n## Moderation\n\nUse /vanish before spectating.' };
      }
      const err = new Error('Not Found');
      err.response = { status: 404 };
      throw err;
    },
  };

  const { server, baseUrl } = await startTestApp({
    httpClient,
    getToken: () => 'ghp_test_token',
  });

  try {
    const res = await fetch(`${baseUrl}/api/staff-docs/search?q=vanish`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'private, no-store');
    const body = await res.json();
    assert.equal(body.results.length, 1);
    assert.equal(body.results[0].title, 'Staff Commands');
    assert.equal(body.results[0].section, 'Moderation');
    assert.equal(body.results[0].url, '/dashboard/staff-docs/staff-commands#moderation');
    assert.equal(body.results[0].category, 'staffDocs');
  } finally {
    server.close();
  }
});

test('GET /api/staff-docs/search is blocked when requireStaffDocsAccess denies access', async () => {
  const { server, baseUrl } = await startTestApp({
    requireStaffDocsAccess: (req, res) => {
      res.status(401).json({ authorized: false, error: 'Authentication required' });
    },
    getToken: () => 'ghp_test_token',
  });

  try {
    const res = await fetch(`${baseUrl}/api/staff-docs/search?q=vanish`);
    assert.equal(res.status, 401);
  } finally {
    server.close();
  }
});

test('rate limits /api/staff-docs* routes with 429 when limit is exceeded', async () => {
  const httpClient = {
    async get() {
      return { data: [] };
    },
  };

  const { server, baseUrl } = await startTestApp({
    httpClient,
    getToken: () => 'ghp_test_token',
    rateLimitConfig: { windowMs: 60_000, limit: 2 },
  });

  try {
    const r1 = await fetch(`${baseUrl}/api/staff-docs`);
    const r2 = await fetch(`${baseUrl}/api/staff-docs`);
    const r3 = await fetch(`${baseUrl}/api/staff-docs`);
    assert.equal(r1.status, 200);
    assert.equal(r2.status, 200);
    assert.equal(r3.status, 429);
    const body = await r3.json();
    assert.match(body.error, /too many/i);
  } finally {
    server.close();
  }
});
