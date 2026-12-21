const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const {
  signToken,
  verifyToken,
  sanitizeReturnTo,
  getAllowedOrigins,
  verifySteamOpenIdCallback,
  createAuthRouter,
  SESSION_COOKIE_NAME,
  HOST_SESSION_COOKIE_NAME,
  TOKEN_TYPE_SESSION,
  TOKEN_TYPE_STEAM_STATE,
} = require('./auth');

function startTestApp(httpClient, options = {}) {
  const app = express();
  const auth = createAuthRouter({
    steamApiKey: '',
    httpClient,
    ...options,
  });
  app.use(auth.router);
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('signToken and verifyToken validate HMAC signature, exp, and token type', () => {
  const secret = 'super-secret-test-key-123456789012';
  const exp = Math.floor(Date.now() / 1000) + 60;
  const token = signToken({ typ: TOKEN_TYPE_SESSION, steamId: '76561198000000001', exp }, secret);

  const verified = verifyToken(token, secret, TOKEN_TYPE_SESSION);
  assert.equal(verified.steamId, '76561198000000001');

  assert.equal(verifyToken(`${token}x`, secret, TOKEN_TYPE_SESSION), null);
  assert.equal(verifyToken(token, 'wrong-secret', TOKEN_TYPE_SESSION), null);
  assert.equal(verifyToken(token, secret, TOKEN_TYPE_STEAM_STATE), null);

  const missingExp = signToken({ typ: TOKEN_TYPE_SESSION, steamId: '76561198000000001' }, secret);
  assert.equal(verifyToken(missingExp, secret, TOKEN_TYPE_SESSION), null);

  const expired = signToken(
    { typ: TOKEN_TYPE_SESSION, steamId: '76561198000000001', exp: Math.floor(Date.now() / 1000) - 10 },
    secret
  );
  assert.equal(verifyToken(expired, secret, TOKEN_TYPE_SESSION), null);
});

test('sanitizeReturnTo prevents open redirects, control characters, and oversized paths', () => {
  assert.equal(sanitizeReturnTo('/staff-docs'), '/staff-docs');
  assert.equal(sanitizeReturnTo('//evil.com'), '/');
  assert.equal(sanitizeReturnTo('https://evil.com'), '/');
  assert.equal(sanitizeReturnTo('/\\evil.com'), '/');
  assert.equal(sanitizeReturnTo('/dashboard\r\nSet-Cookie: evil=1'), '/');
  assert.equal(sanitizeReturnTo('/dashboard\u0000test'), '/');
  assert.equal(sanitizeReturnTo(`/${'a'.repeat(2049)}`), '/');
});

test('getAllowedOrigins omits localhost origins in production', () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevAllowed = process.env.ALLOWED_ORIGINS;
  const prevFrontend = process.env.FRONTEND_URL;
  try {
    delete process.env.ALLOWED_ORIGINS;
    delete process.env.FRONTEND_URL;

    process.env.NODE_ENV = 'production';
    const prodOrigins = getAllowedOrigins();
    assert.equal(prodOrigins.has('https://cablenetwork.online'), true);
    assert.equal(prodOrigins.has('http://localhost:3000'), false);
    assert.equal(prodOrigins.has('http://127.0.0.1:3000'), false);

    process.env.NODE_ENV = 'development';
    const devOrigins = getAllowedOrigins();
    assert.equal(devOrigins.has('http://localhost:3000'), true);
    assert.equal(devOrigins.has('http://127.0.0.1:3000'), true);
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    if (prevAllowed === undefined) delete process.env.ALLOWED_ORIGINS;
    else process.env.ALLOWED_ORIGINS = prevAllowed;
    if (prevFrontend === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = prevFrontend;
  }
});

test('verifySteamOpenIdCallback rejects path mismatches, state mismatches, unsigned fields, and identity mismatch', async () => {
  const baseQuery = {
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'id_res',
    'openid.op_endpoint': 'https://steamcommunity.com/openid/login',
    'openid.claimed_id': 'https://steamcommunity.com/openid/id/76561198000000001',
    'openid.identity': 'https://steamcommunity.com/openid/id/76561198000000001',
    'openid.return_to': 'https://api.example.com/api/auth/steam/callback?state=abc123',
    'openid.response_nonce': '2026-12-16T23:45:00Zabc',
    'openid.signed': 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
  };
  const expectedUrl = 'https://api.example.com/api/auth/steam/callback';
  const neverCalledHttp = {
    async post() {
      throw new Error('should not contact Steam for invalid callback params');
    },
  };

  const badPath = await verifySteamOpenIdCallback(
    { ...baseQuery, 'openid.return_to': 'https://api.example.com/api/auth/steam/callback-evil?state=abc123' },
    expectedUrl,
    neverCalledHttp,
    'abc123'
  );
  assert.equal(badPath.valid, false);
  assert.equal(badPath.reason, 'invalid_return_to');

  const badState = await verifySteamOpenIdCallback(
    baseQuery,
    expectedUrl,
    neverCalledHttp,
    'different-nonce'
  );
  assert.equal(badState.valid, false);
  assert.equal(badState.reason, 'invalid_return_to_state');

  const missingSigned = await verifySteamOpenIdCallback(
    { ...baseQuery, 'openid.signed': 'op_endpoint,return_to' },
    expectedUrl,
    neverCalledHttp,
    'abc123'
  );
  assert.equal(missingSigned.valid, false);
  assert.equal(missingSigned.reason, 'missing_signed_fields');

  const identityMismatch = await verifySteamOpenIdCallback(
    { ...baseQuery, 'openid.identity': 'https://steamcommunity.com/openid/id/76561198000000000' },
    expectedUrl,
    neverCalledHttp,
    'abc123'
  );
  assert.equal(identityMismatch.valid, false);
  assert.equal(identityMismatch.reason, 'identity_mismatch');
});

test('Steam OpenID login flow sets HttpOnly session cookie and enforces /api/staff-docs/access for STAFF_STEAM_IDS only', async () => {
  const prevAllowedIds = process.env.STAFF_STEAM_IDS;
  process.env.STAFF_STEAM_IDS = '76561198000000001';
  let lastVerifiedPostBody = null;
  const mockHttp = {
    async post(url, body) {
      assert.equal(url, 'https://steamcommunity.com/openid/login');
      lastVerifiedPostBody = body;
      return { data: 'ns:http://specs.openid.net/auth/2.0\nis_valid:true\n' };
    },
    async get() {
      return { data: { response: { players: [] } } };
    },
  };

  const { server, baseUrl } = await startTestApp(mockHttp);
  try {
    // 1. Unauthenticated access to /api/staff-docs/access returns 401
    const unauthRes = await fetch(`${baseUrl}/api/staff-docs/access`);
    assert.equal(unauthRes.status, 401);

    // 2. Initiate Steam login
    const startRes = await fetch(
      `${baseUrl}/api/auth/steam?returnTo=%2Fstaff-docs&origin=http%3A%2F%2Flocalhost%3A3000`,
      { redirect: 'manual' }
    );
    assert.equal(startRes.status, 302);
    const steamRedirect = new URL(startRes.headers.get('location'));
    assert.equal(steamRedirect.origin + steamRedirect.pathname, 'https://steamcommunity.com/openid/login');
    const stateCookie = startRes.headers.get('set-cookie').split(';')[0];
    const callbackUrl = new URL(steamRedirect.searchParams.get('openid.return_to'));
    const nonce = callbackUrl.searchParams.get('state');
    assert.ok(nonce);

    // 3. Complete callback as authorized user 76561198000000001
    const callbackParams = new URLSearchParams({
      state: nonce,
      'openid.ns': 'http://specs.openid.net/auth/2.0',
      'openid.mode': 'id_res',
      'openid.op_endpoint': 'https://steamcommunity.com/openid/login',
      'openid.claimed_id': 'https://steamcommunity.com/openid/id/76561198000000001',
      'openid.identity': 'https://steamcommunity.com/openid/id/76561198000000001',
      'openid.return_to': callbackUrl.toString(),
      'openid.response_nonce': '2026-12-16T23:45:00Zabc',
      'openid.assoc_handle': '1234567890',
      'openid.signed': 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
      'openid.sig': 'dummy-signature',
    });

    const cbRes = await fetch(`${baseUrl}/api/auth/steam/callback?${callbackParams.toString()}`, {
      redirect: 'manual',
      headers: { Cookie: stateCookie },
    });
    assert.equal(cbRes.status, 302);
    assert.equal(cbRes.headers.get('location'), 'http://localhost:3000/staff-docs');
    assert.match(lastVerifiedPostBody, /openid\.mode=check_authentication/);

    const setCookies = cbRes.headers.getSetCookie();
    const sessionSetCookie = setCookies.find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
    assert.ok(sessionSetCookie);
    assert.match(sessionSetCookie, /HttpOnly/);
    assert.match(sessionSetCookie, /SameSite=Strict/);
    const sessionCookie = sessionSetCookie.split(';')[0];

    // 4. Authorized user gets 200 on /api/staff-docs/access
    const allowedRes = await fetch(`${baseUrl}/api/staff-docs/access`, {
      headers: { Cookie: sessionCookie },
    });
    assert.equal(allowedRes.status, 200);
    const allowedJson = await allowedRes.json();
    assert.equal(allowedJson.authorized, true);
    assert.equal(allowedJson.user.steamId, '76561198000000001');

    // 5. Unauthorized Steam ID gets 403 on /api/staff-docs/access
    const startOther = await fetch(
      `${baseUrl}/api/auth/steam?returnTo=%2Fstaff-docs&origin=http%3A%2F%2Flocalhost%3A3000`,
      { redirect: 'manual' }
    );
    const otherStateCookie = startOther.headers.get('set-cookie').split(';')[0];
    const otherCallbackUrl = new URL(
      new URL(startOther.headers.get('location')).searchParams.get('openid.return_to')
    );
    const otherCbParams = new URLSearchParams({
      state: otherCallbackUrl.searchParams.get('state'),
      'openid.ns': 'http://specs.openid.net/auth/2.0',
      'openid.mode': 'id_res',
      'openid.op_endpoint': 'https://steamcommunity.com/openid/login',
      'openid.claimed_id': 'https://steamcommunity.com/openid/id/76561198000000000',
      'openid.identity': 'https://steamcommunity.com/openid/id/76561198000000000',
      'openid.return_to': otherCallbackUrl.toString(),
      'openid.response_nonce': '2026-12-16T23:45:01Zdef',
      'openid.assoc_handle': '1234567890',
      'openid.signed': 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
      'openid.sig': 'dummy-signature',
    });
    const otherCbRes = await fetch(`${baseUrl}/api/auth/steam/callback?${otherCbParams.toString()}`, {
      redirect: 'manual',
      headers: { Cookie: otherStateCookie },
    });
    const otherSessionCookie = otherCbRes.headers
      .getSetCookie()
      .find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`))
      .split(';')[0];

    const forbiddenRes = await fetch(`${baseUrl}/api/staff-docs/access`, {
      headers: { Cookie: otherSessionCookie },
    });
    assert.equal(forbiddenRes.status, 403);
    const forbiddenJson = await forbiddenRes.json();
    assert.equal(forbiddenJson.authorized, false);
  } finally {
    if (prevAllowedIds === undefined) {
      delete process.env.STAFF_STEAM_IDS;
    } else {
      process.env.STAFF_STEAM_IDS = prevAllowedIds;
    }
    server.close();
  }
});

test('HTTPS requests use __Host- session cookie with Secure and SameSite=Strict and ignore unprefixed cookie', async () => {
  const mockHttp = {
    async post() {
      return { data: 'ns:http://specs.openid.net/auth/2.0\nis_valid:true\n' };
    },
    async get() {
      return { data: { response: { players: [] } } };
    },
  };

  const { server, baseUrl } = await startTestApp(mockHttp);
  try {
    const startRes = await fetch(
      `${baseUrl}/api/auth/steam?returnTo=%2F&origin=https%3A%2F%2Fcablenetwork.online`,
      {
        redirect: 'manual',
        headers: { 'X-Forwarded-Proto': 'https' },
      }
    );
    assert.equal(startRes.status, 302);
    const stateSetCookie = startRes.headers.get('set-cookie');
    assert.match(stateSetCookie, /SameSite=Lax/);
    assert.match(stateSetCookie, /Secure/);
    const stateCookie = stateSetCookie.split(';')[0];

    const steamRedirect = new URL(startRes.headers.get('location'));
    const callbackUrl = new URL(steamRedirect.searchParams.get('openid.return_to'));
    const nonce = callbackUrl.searchParams.get('state');

    const callbackParams = new URLSearchParams({
      state: nonce,
      'openid.ns': 'http://specs.openid.net/auth/2.0',
      'openid.mode': 'id_res',
      'openid.op_endpoint': 'https://steamcommunity.com/openid/login',
      'openid.claimed_id': 'https://steamcommunity.com/openid/id/76561198000000001',
      'openid.identity': 'https://steamcommunity.com/openid/id/76561198000000001',
      'openid.return_to': callbackUrl.toString(),
      'openid.response_nonce': '2026-12-16T23:45:00Zabc',
      'openid.assoc_handle': '1234567890',
      'openid.signed': 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
      'openid.sig': 'dummy-signature',
    });

    const cbRes = await fetch(`${baseUrl}/api/auth/steam/callback?${callbackParams.toString()}`, {
      redirect: 'manual',
      headers: {
        Cookie: stateCookie,
        'X-Forwarded-Proto': 'https',
      },
    });
    assert.equal(cbRes.status, 302);
    const setCookies = cbRes.headers.getSetCookie();
    const hostSessionSetCookie = setCookies.find((c) => c.startsWith(`${HOST_SESSION_COOKIE_NAME}=`));
    assert.ok(hostSessionSetCookie);
    assert.match(hostSessionSetCookie, /HttpOnly/);
    assert.match(hostSessionSetCookie, /Secure/);
    assert.match(hostSessionSetCookie, /SameSite=Strict/);
    assert.match(hostSessionSetCookie, /Path=\//);
    assert.doesNotMatch(hostSessionSetCookie, /Domain=/i);

    const hostSessionCookie = hostSessionSetCookie.split(';')[0];
    const tokenValue = hostSessionCookie.slice(`${HOST_SESSION_COOKIE_NAME}=`.length);

    // Valid __Host- cookie authenticates over HTTPS
    const meOk = await fetch(`${baseUrl}/api/auth/me`, {
      headers: {
        Cookie: hostSessionCookie,
        'X-Forwarded-Proto': 'https',
      },
    });
    const meOkJson = await meOk.json();
    assert.equal(meOkJson.authenticated, true);
    assert.equal(meOkJson.user.steamId, '76561198000000001');

    // Unprefixed ccrp_session is ignored over HTTPS (prevents subdomain cookie tossing)
    const meTossed = await fetch(`${baseUrl}/api/auth/me`, {
      headers: {
        Cookie: `${SESSION_COOKIE_NAME}=${tokenValue}`,
        'X-Forwarded-Proto': 'https',
      },
    });
    const meTossedJson = await meTossed.json();
    assert.equal(meTossedJson.authenticated, false);
  } finally {
    server.close();
  }
});

test('POST /api/auth/logout enforces allowed Origin and Sec-Fetch-Site to prevent logout CSRF', async () => {
  const { server, baseUrl } = await startTestApp();
  try {
    const noOriginRes = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });
    assert.equal(noOriginRes.status, 403);

    const evilOriginRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(evilOriginRes.status, 403);

    const crossSiteRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        Origin: 'https://cablenetwork.online',
        'Sec-Fetch-Site': 'cross-site',
      },
    });
    assert.equal(crossSiteRes.status, 403);

    const okOriginRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: {
        Origin: 'https://cablenetwork.online',
        'Sec-Fetch-Site': 'same-site',
      },
    });
    assert.equal(okOriginRes.status, 200);
    const body = await okOriginRes.json();
    assert.equal(body.ok, true);
  } finally {
    server.close();
  }
});

test('rate limits /api/auth/* routes with 429 when limit is exceeded', async () => {
  const { server, baseUrl } = await startTestApp(undefined, {
    rateLimitConfig: { authLimit: 2, authWindowMs: 60_000 },
  });
  try {
    const r1 = await fetch(`${baseUrl}/api/auth/steam`, { redirect: 'manual' });
    assert.equal(r1.status, 302);
    const r2 = await fetch(`${baseUrl}/api/auth/steam`, { redirect: 'manual' });
    assert.equal(r2.status, 302);
    const r3 = await fetch(`${baseUrl}/api/auth/steam`, { redirect: 'manual' });
    assert.equal(r3.status, 429);
    const body = await r3.json();
    assert.match(body.error, /Too many authentication attempts/i);
  } finally {
    server.close();
  }
});
