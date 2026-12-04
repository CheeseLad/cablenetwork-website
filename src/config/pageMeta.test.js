import { describe, test, expect } from 'vitest';
import { ROUTE_META, getPageMeta, SITE_URL } from './pageMeta';

describe('pageMeta', () => {
  test('returns home metadata for root route', () => {
    const meta = getPageMeta('/');
    expect(meta.fullTitle).toBe('Home | Cable Creative Roleplay');
    expect(meta.ogTitle).toBe('Cable Creative Roleplay');
    expect(meta.url).toBe(SITE_URL);
    expect(meta.image).toBe(`${SITE_URL}/logo512.png`);
  });

  test('returns page-specific metadata for sub-routes regardless of trailing slash or case', () => {
    const meta = getPageMeta('/Server-Rules/');
    expect(meta.fullTitle).toBe('Server Rules | Cable Creative Roleplay');
    expect(meta.ogTitle).toBe('Server Rules | Cable Creative Roleplay');
    expect(meta.description).toContain('gameplay and roleplay rules');
    expect(meta.url).toBe(`${SITE_URL}/server-rules`);
  });

  test('includes economy-guide and crypto-guide routes', () => {
    expect(ROUTE_META['/economy-guide']).toBeDefined();
    expect(ROUTE_META['/crypto-guide']).toBeDefined();
    expect(getPageMeta('/economy-guide').ogTitle).toBe('Economy Guide | Cable Creative Roleplay');
    expect(getPageMeta('/crypto-guide').ogTitle).toBe('Cryptocurrency Guide | Cable Creative Roleplay');
  });

  test('returns 404 metadata for unknown routes', () => {
    const meta = getPageMeta('/does-not-exist');
    expect(meta.fullTitle).toBe('Page Not Found | Cable Creative Roleplay');
    expect(meta.url).toBe(`${SITE_URL}/does-not-exist`);
  });
});
