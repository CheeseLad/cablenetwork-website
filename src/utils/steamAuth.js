import { API_URL } from '../config/api';

const MAX_RETURN_TO_LENGTH = 2048;

function hasControlChars(str) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function sanitizeReturnTo(returnTo = '/') {
  if (typeof returnTo !== 'string') return '/';
  const trimmed = returnTo.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.length > MAX_RETURN_TO_LENGTH ||
    hasControlChars(trimmed)
  ) {
    return '/';
  }
  return trimmed;
}

export function getSteamLoginUrl(returnTo = '/') {
  const safeReturnTo = sanitizeReturnTo(returnTo);
  const params = new URLSearchParams({ returnTo: safeReturnTo });

  if (typeof window !== 'undefined' && window.location?.origin) {
    params.set('origin', window.location.origin);
  }

  return `${API_URL}/api/auth/steam?${params.toString()}`;
}

export async function fetchAuthSession({ signal } = {}) {
  const response = await fetch(`${API_URL}/api/auth/me`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    signal,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error || `Authentication check failed (HTTP ${response.status})`);
  }

  return {
    authenticated: Boolean(data.authenticated && data.user?.steamId),
    user: data.user || null,
  };
}

export async function fetchStaffDocsAccess({ signal } = {}) {
  const response = await fetch(`${API_URL}/api/staff-docs/access`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    signal,
  });

  const data = await response.json().catch(() => null);
  if (response.status === 401) {
    return {
      status: 401,
      authorized: false,
      authenticated: false,
      user: null,
      error: data?.error || 'Authentication required',
    };
  }

  if (response.status === 403) {
    return {
      status: 403,
      authorized: false,
      authenticated: true,
      user: data?.user || null,
      error: data?.error || 'You do not have permission to access Staff Docs.',
    };
  }

  if (!response.ok || !data) {
    throw new Error(data?.error || `Access check failed (HTTP ${response.status})`);
  }

  return {
    status: response.status,
    authorized: Boolean(data.authorized),
    authenticated: Boolean(data.authenticated),
    user: data.user || null,
    error: null,
  };
}

export async function logoutSteamSession() {
  const response = await fetch(`${API_URL}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Sign out failed (HTTP ${response.status})`);
  }
}
