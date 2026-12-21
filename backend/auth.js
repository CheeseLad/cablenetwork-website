const crypto = require('node:crypto');
const axios = require('axios');
const { rateLimit } = require('express-rate-limit');

const STEAM_OPENID_ENDPOINT = 'https://steamcommunity.com/openid/login';
const STEAM_OPENID_NS = 'http://specs.openid.net/auth/2.0';
const STEAM_OPENID_IDENTIFIER_SELECT = 'http://specs.openid.net/auth/2.0/identifier_select';
const STEAM_CLAIMED_ID_REGEX = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/;

const SESSION_COOKIE_NAME = 'ccrp_session';
const HOST_SESSION_COOKIE_NAME = '__Host-ccrp_session';
const STATE_COOKIE_NAME = 'ccrp_steam_state';
const TOKEN_TYPE_SESSION = 'session';
const TOKEN_TYPE_STEAM_STATE = 'steam_state';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const STATE_TTL_SECONDS = 10 * 60; // 10 minutes
const MAX_RETURN_TO_LENGTH = 2048;
const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;
const REQUIRED_OPENID_SIGNED_FIELDS = [
  'op_endpoint',
  'claimed_id',
  'identity',
  'return_to',
  'response_nonce',
];
const PROD_ALLOWED_ORIGINS = [
  'https://cablenetwork.online',
  'https://www.cablenetwork.online',
];
const DEV_ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

function parseListEnv(value, fallback) {
  if (!value || !String(value).trim()) {
    return [...fallback];
  }
  return String(value)
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function getAllowedOrigins() {
  const configured = parseListEnv(process.env.ALLOWED_ORIGINS, []);
  const frontendUrl = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.trim().replace(/\/+$/, '')
    : null;
  const defaults =
    process.env.NODE_ENV === 'production'
      ? PROD_ALLOWED_ORIGINS
      : [...PROD_ALLOWED_ORIGINS, ...DEV_ALLOWED_ORIGINS];
  const origins = new Set([...defaults, ...configured]);
  if (frontendUrl) {
    origins.add(frontendUrl);
  }
  return origins;
}

function getDefaultFrontendOrigin() {
  if (process.env.FRONTEND_URL && process.env.FRONTEND_URL.trim()) {
    return process.env.FRONTEND_URL.trim().replace(/\/+$/, '');
  }
  return 'https://cablenetwork.online';
}

function getAllowedStaffDocsSteamIds() {
  return new Set(parseListEnv(process.env.STAFF_STEAM_IDS, []));
}

function sanitizeReturnTo(returnTo) {
  if (typeof returnTo !== 'string') return '/';
  const trimmed = returnTo.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.length > MAX_RETURN_TO_LENGTH ||
    CONTROL_CHAR_REGEX.test(trimmed)
  ) {
    return '/';
  }
  return trimmed;
}

function resolveFrontendOrigin(candidate, allowedOrigins) {
  if (typeof candidate === 'string') {
    const normalized = candidate.trim().replace(/\/+$/, '');
    if (allowedOrigins.has(normalized)) {
      return normalized;
    }
  }
  return getDefaultFrontendOrigin();
}

function getBackendOrigin(req) {
  if (process.env.BACKEND_URL && process.env.BACKEND_URL.trim()) {
    return process.env.BACKEND_URL.trim().replace(/\/+$/, '');
  }
  const forwardedProto = req.get('x-forwarded-proto');
  const proto = forwardedProto ? forwardedProto.split(',')[0].trim() : req.protocol || 'http';
  const host = req.get('x-forwarded-host') || req.get('host');
  return `${proto}://${host}`;
}

function isSecureRequest(req) {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;
  const forwardedProto = req.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return Boolean(req.secure);
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') {
    return cookies;
  }
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }
  return cookies;
}

function serializeCookie(name, value, options = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`];
  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${Math.floor(options.maxAge)}`);
  }
  parts.push(`Path=${options.path || '/'}`);
  if (options.httpOnly !== false) {
    parts.push('HttpOnly');
  }
  if (options.secure) {
    parts.push('Secure');
  }
  if (options.sameSite) {
    parts.push(`SameSite=${options.sameSite}`);
  }
  return parts.join('; ');
}

function signToken(payload, secret) {
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function timingSafeStringEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyToken(token, secret, expectedType) {
  if (!token || typeof token !== 'string') return null;
  const dotIndex = token.indexOf('.');
  if (dotIndex === -1 || dotIndex !== token.lastIndexOf('.')) return null;

  const encodedPayload = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  if (!timingSafeStringEqual(providedSig, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!payload || typeof payload !== 'object') return null;
    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
      return null;
    }
    if (Date.now() >= payload.exp * 1000) {
      return null;
    }
    if (expectedType && payload.typ !== expectedType) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function buildSteamOpenIdRedirectUrl({ returnTo, realm }) {
  const params = new URLSearchParams({
    'openid.ns': STEAM_OPENID_NS,
    'openid.mode': 'checkid_setup',
    'openid.return_to': returnTo,
    'openid.realm': realm,
    'openid.identity': STEAM_OPENID_IDENTIFIER_SELECT,
    'openid.claimed_id': STEAM_OPENID_IDENTIFIER_SELECT,
  });
  return `${STEAM_OPENID_ENDPOINT}?${params.toString()}`;
}

async function verifySteamOpenIdCallback(
  query,
  expectedCallbackUrl,
  httpClient = axios,
  expectedNonce
) {
  if (!query || query['openid.mode'] !== 'id_res') {
    return { valid: false, reason: query?.['openid.mode'] === 'cancel' ? 'cancelled' : 'invalid_mode' };
  }

  if (query['openid.ns'] !== STEAM_OPENID_NS) {
    return { valid: false, reason: 'invalid_ns' };
  }

  if (query['openid.op_endpoint'] !== STEAM_OPENID_ENDPOINT) {
    return { valid: false, reason: 'invalid_endpoint' };
  }

  const returnToRaw = typeof query['openid.return_to'] === 'string' ? query['openid.return_to'] : '';
  let parsedReturnTo;
  let parsedExpected;
  try {
    parsedReturnTo = new URL(returnToRaw);
    parsedExpected = new URL(expectedCallbackUrl);
  } catch {
    return { valid: false, reason: 'invalid_return_to' };
  }

  if (
    parsedReturnTo.origin !== parsedExpected.origin ||
    parsedReturnTo.pathname !== parsedExpected.pathname
  ) {
    return { valid: false, reason: 'invalid_return_to' };
  }

  if (expectedNonce && !timingSafeStringEqual(parsedReturnTo.searchParams.get('state'), expectedNonce)) {
    return { valid: false, reason: 'invalid_return_to_state' };
  }

  const signedRaw = typeof query['openid.signed'] === 'string' ? query['openid.signed'] : '';
  const signedFields = new Set(signedRaw.split(',').map((f) => f.trim()).filter(Boolean));
  if (!REQUIRED_OPENID_SIGNED_FIELDS.every((field) => signedFields.has(field))) {
    return { valid: false, reason: 'missing_signed_fields' };
  }

  const claimedId = typeof query['openid.claimed_id'] === 'string' ? query['openid.claimed_id'] : '';
  const identity = typeof query['openid.identity'] === 'string' ? query['openid.identity'] : '';
  if (identity !== claimedId) {
    return { valid: false, reason: 'identity_mismatch' };
  }

  const match = claimedId.match(STEAM_CLAIMED_ID_REGEX);
  if (!match) {
    return { valid: false, reason: 'invalid_claimed_id' };
  }
  const steamId = match[1];

  const verifyParams = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (!key.startsWith('openid.')) continue;
    if (Array.isArray(value)) {
      verifyParams.set(key, String(value[0]));
    } else if (value !== undefined && value !== null) {
      verifyParams.set(key, String(value));
    }
  }
  verifyParams.set('openid.mode', 'check_authentication');

  const response = await httpClient.post(STEAM_OPENID_ENDPOINT, verifyParams.toString(), {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    timeout: 10000,
    responseType: 'text',
  });

  const body = typeof response.data === 'string' ? response.data : String(response.data || '');
  const isValid = /^is_valid:true$/m.test(body);
  if (!isValid) {
    return { valid: false, reason: 'steam_rejected' };
  }

  return { valid: true, steamId };
}

async function fetchSteamProfileSummary(steamId, steamApiKey, httpClient = axios) {
  if (!steamApiKey) return null;
  try {
    const response = await httpClient.get(
      'https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/',
      {
        params: {
          key: steamApiKey,
          steamids: steamId,
        },
        timeout: 8000,
      }
    );
    const player = response.data?.response?.players?.[0];
    if (!player) return null;
    return {
      personaName: player.personaname || null,
      avatarUrl: player.avatarfull || player.avatarmedium || player.avatar || null,
    };
  } catch {
    return null;
  }
}

function createAuthRouter({ steamApiKey, logger, httpClient = axios, rateLimitConfig = {} } = {}) {
  const express = require('express');
  const router = express.Router();

  const authActionLimiter = rateLimit({
    windowMs: rateLimitConfig.authWindowMs ?? 15 * 60 * 1000,
    limit: rateLimitConfig.authLimit ?? 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please try again later.' },
  });

  const sessionCheckLimiter = rateLimit({
    windowMs: rateLimitConfig.sessionWindowMs ?? 15 * 60 * 1000,
    limit: rateLimitConfig.sessionLimit ?? 120,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many session check requests. Please try again later.' },
  });

  const rawSecret = process.env.SESSION_SECRET ? process.env.SESSION_SECRET.trim() : '';
  const hasValidSecret = rawSecret.length >= 32;
  const sessionSecret = hasValidSecret ? rawSecret : crypto.randomBytes(32).toString('hex');

  if (!hasValidSecret) {
    const logFn = process.env.NODE_ENV === 'production' ? logger?.error : logger?.warn;
    logFn?.(
      'SESSION_SECRET is not set (or <32 chars); using an ephemeral secret that will invalidate sessions on restart.'
    );
  }

  const allowedOrigins = getAllowedOrigins();
  const allowedStaffDocsIds = getAllowedStaffDocsSteamIds();

  function getSessionCookieName(req) {
    return isSecureRequest(req) ? HOST_SESSION_COOKIE_NAME : SESSION_COOKIE_NAME;
  }

  function getSessionFromRequest(req) {
    const cookies = parseCookies(req.headers.cookie);
    const cookieName = getSessionCookieName(req);
    const payload = verifyToken(cookies[cookieName], sessionSecret, TOKEN_TYPE_SESSION);
    if (!payload || !/^\d{17}$/.test(String(payload.steamId || ''))) {
      return null;
    }
    return {
      steamId: String(payload.steamId),
      personaName: payload.personaName || null,
      avatarUrl: payload.avatarUrl || null,
      canAccessStaffDocs: allowedStaffDocsIds.has(String(payload.steamId)),
    };
  }

  function requireAllowedOrigin(req, res, next) {
    const fetchSite = req.get('sec-fetch-site');
    if (typeof fetchSite === 'string') {
      const normalizedSite = fetchSite.trim().toLowerCase();
      if (normalizedSite && normalizedSite !== 'same-origin' && normalizedSite !== 'same-site') {
        res.setHeader('Cache-Control', 'no-store');
        res.status(403).json({ error: 'Forbidden cross-site request' });
        return;
      }
    }

    const origin = req.get('origin');
    const normalized = typeof origin === 'string' ? origin.trim().replace(/\/+$/, '') : '';
    if (!normalized || !allowedOrigins.has(normalized)) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    next();
  }

  function getSessionCookieOptions(req, maxAge) {
    const secure = isSecureRequest(req);
    return {
      httpOnly: true,
      secure,
      sameSite: 'Strict',
      path: '/',
      maxAge,
    };
  }

  function getStateCookieOptions(req, maxAge) {
    const secure = isSecureRequest(req);
    return {
      httpOnly: true,
      secure,
      sameSite: 'Lax',
      path: '/api/auth/steam',
      maxAge,
    };
  }

  function requireAuth(req, res, next) {
    res.setHeader('Cache-Control', 'no-store');
    const user = getSessionFromRequest(req);
    if (!user) {
      res.status(401).json({
        authenticated: false,
        error: 'Authentication required',
      });
      return;
    }
    req.authUser = user;
    next();
  }

  function requireStaffDocsAccess(req, res, next) {
    res.setHeader('Cache-Control', 'no-store');
    const user = getSessionFromRequest(req);
    if (!user) {
      res.status(401).json({
        authorized: false,
        authenticated: false,
        error: 'Authentication required',
      });
      return;
    }
    if (!user.canAccessStaffDocs) {
      res.status(403).json({
        authorized: false,
        authenticated: true,
        user,
        error: 'Forbidden: your Steam account does not have access to Staff Docs.',
      });
      return;
    }
    req.authUser = user;
    next();
  }

  router.get('/api/auth/steam', authActionLimiter, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const returnTo = sanitizeReturnTo(req.query.returnTo);
    const frontendOrigin = resolveFrontendOrigin(
      req.query.origin || req.get('origin') || req.get('referer')?.replace(/^(https?:\/\/[^/]+).*$/, '$1'),
      allowedOrigins
    );
    const nonce = crypto.randomBytes(16).toString('hex');
    const nowSec = Math.floor(Date.now() / 1000);
    const stateToken = signToken(
      {
        typ: TOKEN_TYPE_STEAM_STATE,
        nonce,
        returnTo,
        frontendOrigin,
        exp: nowSec + STATE_TTL_SECONDS,
      },
      sessionSecret
    );

    const backendOrigin = getBackendOrigin(req);
    const callbackUrl = `${backendOrigin}/api/auth/steam/callback?state=${encodeURIComponent(nonce)}`;
    const steamUrl = buildSteamOpenIdRedirectUrl({
      returnTo: callbackUrl,
      realm: backendOrigin,
    });

    res.append('Set-Cookie', serializeCookie(STATE_COOKIE_NAME, stateToken, getStateCookieOptions(req, STATE_TTL_SECONDS)));
    res.redirect(302, steamUrl);
  });

  router.get('/api/auth/steam/callback', authActionLimiter, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const cookies = parseCookies(req.headers.cookie);
    const statePayload = verifyToken(
      cookies[STATE_COOKIE_NAME],
      sessionSecret,
      TOKEN_TYPE_STEAM_STATE
    );

    // Always clear state cookie immediately
    res.append('Set-Cookie', serializeCookie(STATE_COOKIE_NAME, '', getStateCookieOptions(req, 0)));

    const frontendOrigin = resolveFrontendOrigin(statePayload?.frontendOrigin, allowedOrigins);
    const returnTo = sanitizeReturnTo(statePayload?.returnTo);

    if (
      !statePayload ||
      typeof req.query.state !== 'string' ||
      !timingSafeStringEqual(req.query.state, String(statePayload.nonce || ''))
    ) {
      logger?.warn?.('Steam OpenID callback rejected due to invalid or missing state', {
        requestId: req.requestId,
      });
      res.redirect(302, `${frontendOrigin}/?authError=invalid_state`);
      return;
    }

    try {
      const backendOrigin = getBackendOrigin(req);
      const expectedCallbackUrl = `${backendOrigin}/api/auth/steam/callback`;
      const verification = await verifySteamOpenIdCallback(
        req.query,
        expectedCallbackUrl,
        httpClient,
        String(statePayload.nonce)
      );

      if (!verification.valid) {
        logger?.warn?.('Steam OpenID verification failed', {
          requestId: req.requestId,
          reason: verification.reason,
        });
        const errorCode = verification.reason === 'cancelled' ? 'cancelled' : 'steam_auth_failed';
        res.redirect(302, `${frontendOrigin}/?authError=${errorCode}`);
        return;
      }

      const profile = await fetchSteamProfileSummary(verification.steamId, steamApiKey, httpClient);
      const nowSec = Math.floor(Date.now() / 1000);
      const sessionToken = signToken(
        {
          typ: TOKEN_TYPE_SESSION,
          steamId: verification.steamId,
          personaName: profile?.personaName || null,
          avatarUrl: profile?.avatarUrl || null,
          iat: nowSec,
          exp: nowSec + SESSION_TTL_SECONDS,
        },
        sessionSecret
      );

      const sessionCookieName = getSessionCookieName(req);
      res.append(
        'Set-Cookie',
        serializeCookie(sessionCookieName, sessionToken, getSessionCookieOptions(req, SESSION_TTL_SECONDS))
      );
      if (sessionCookieName !== SESSION_COOKIE_NAME) {
        res.append(
          'Set-Cookie',
          serializeCookie(SESSION_COOKIE_NAME, '', getSessionCookieOptions(req, 0))
        );
      }

      logger?.info?.('Steam OpenID login succeeded', {
        requestId: req.requestId,
        steamId: verification.steamId,
      });

      res.redirect(302, `${frontendOrigin}${returnTo}`);
    } catch (err) {
      logger?.error?.('Steam OpenID callback error', {
        requestId: req.requestId,
        errorMessage: err?.message || 'Unknown error',
        errorCode: err?.code || null,
        upstreamStatus: err?.response?.status || null,
      });
      res.redirect(302, `${frontendOrigin}/?authError=steam_auth_failed`);
    }
  });

  router.get('/api/auth/me', sessionCheckLimiter, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const user = getSessionFromRequest(req);
    if (!user) {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, user });
  });

  router.post('/api/auth/logout', authActionLimiter, requireAllowedOrigin, (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const sessionCookieName = getSessionCookieName(req);
    res.append('Set-Cookie', serializeCookie(sessionCookieName, '', getSessionCookieOptions(req, 0)));
    if (sessionCookieName !== SESSION_COOKIE_NAME) {
      res.append('Set-Cookie', serializeCookie(SESSION_COOKIE_NAME, '', getSessionCookieOptions(req, 0)));
    }
    res.json({ ok: true });
  });

  router.get('/api/staff-docs/access', sessionCheckLimiter, requireStaffDocsAccess, (req, res) => {
    res.json({
      authorized: true,
      authenticated: true,
      user: req.authUser,
    });
  });

  return {
    router,
    allowedOrigins,
    getSessionFromRequest,
    requireAllowedOrigin,
    requireAuth,
    requireStaffDocsAccess,
  };
}

module.exports = {
  SESSION_COOKIE_NAME,
  HOST_SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  TOKEN_TYPE_SESSION,
  TOKEN_TYPE_STEAM_STATE,
  getAllowedOrigins,
  sanitizeReturnTo,
  parseCookies,
  serializeCookie,
  signToken,
  verifyToken,
  buildSteamOpenIdRedirectUrl,
  verifySteamOpenIdCallback,
  createAuthRouter,
};
