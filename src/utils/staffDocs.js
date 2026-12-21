import { API_URL } from '../config/api';

export async function fetchStaffDocsList({ signal } = {}) {
  const response = await fetch(`${API_URL}/api/staff-docs`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    signal,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error || `Failed to load staff docs (HTTP ${response.status})`);
  }

  return Array.isArray(data.docs) ? data.docs : [];
}

export async function fetchStaffDoc(slug, { signal } = {}) {
  if (!slug) {
    throw new Error('No staff document specified.');
  }

  const response = await fetch(`${API_URL}/api/staff-docs/${encodeURIComponent(slug)}`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    signal,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error || `Failed to load staff document (HTTP ${response.status})`);
  }

  return {
    slug: data.slug || slug,
    title: data.title || slug,
    content: typeof data.content === 'string' ? data.content : '',
  };
}

export async function searchStaffDocs(query, { limit = 10, signal } = {}) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) {
    return [];
  }

  const params = new URLSearchParams({
    q: trimmed,
    limit: String(limit),
  });

  const response = await fetch(`${API_URL}/api/staff-docs/search?${params.toString()}`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    signal,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error || `Failed to search staff docs (HTTP ${response.status})`);
  }

  return Array.isArray(data.results) ? data.results : [];
}
