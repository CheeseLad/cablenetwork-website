import fs from 'node:fs';
import path from 'node:path';
import { describe, test, expect } from 'vitest';
import { ROUTE_META, getPageMeta, SITE_URL } from './pageMeta';
import { MOD_ID_DOCS, getModIdDoc } from './docsConfig';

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

  test('includes economy-guide, crypto-guide, mod-ids-list, unturned-ids, and black-market routes', () => {
    expect(ROUTE_META['/economy-guide']).toBeDefined();
    expect(ROUTE_META['/crypto-guide']).toBeDefined();
    expect(ROUTE_META['/mod-ids-list']).toBeDefined();
    expect(ROUTE_META['/unturned-ids']).toBeDefined();
    expect(ROUTE_META['/black-market']).toBeDefined();
    expect(getPageMeta('/economy-guide').ogTitle).toBe('Economy Guide | Cable Creative Roleplay');
    expect(getPageMeta('/crypto-guide').ogTitle).toBe('Cryptocurrency Guide | Cable Creative Roleplay');
    expect(getPageMeta('/mod-ids-list').ogTitle).toBe('Mod IDs List | Cable Creative Roleplay');
    expect(getPageMeta('/unturned-ids').ogTitle).toBe('Unturned IDs List | Cable Creative Roleplay');
    expect(getPageMeta('/black-market').ogTitle).toBe('Black Market | Cable Creative Roleplay');
  });

  test('includes mod-ids routes for every configured workshop mod document', () => {
    const modDocs = Object.values(MOD_ID_DOCS);
    expect(modDocs.length).toBe(33);

    for (const doc of modDocs) {
      const route = `/mod-ids/${doc.id}`;
      expect(ROUTE_META[route]).toBeDefined();
      expect(getPageMeta(route).fullTitle).toBe(`${doc.title} | Cable Creative Roleplay`);
      expect(getModIdDoc(doc.id)).toEqual(doc);
      expect(getModIdDoc(doc.slug)).toEqual(doc);
    }

    expect(getPageMeta('/mod-ids/vanilla-architecture-by-jp').fullTitle).toBe(
      'Vanilla Architecture by Jp BETA - Mod IDs | Cable Creative Roleplay'
    );
  });

  test('returns 404 metadata for unknown routes', () => {
    const meta = getPageMeta('/does-not-exist');
    expect(meta.fullTitle).toBe('Page Not Found | Cable Creative Roleplay');
    expect(meta.url).toBe(`${SITE_URL}/does-not-exist`);
    expect(meta.isNotFound).toBe(true);
    expect(getPageMeta('/').isNotFound).toBe(false);
  });

  test('returns noindex metadata for staff docs base and slug routes', () => {
    const baseMeta = getPageMeta('/dashboard/staff-docs');
    expect(baseMeta.fullTitle).toBe('Staff Docs | Cable Creative Roleplay');
    expect(baseMeta.noindex).toBe(true);
    expect(baseMeta.isNotFound).toBe(false);

    const slugMeta = getPageMeta('/dashboard/staff-docs/staff-guide');
    expect(slugMeta.fullTitle).toBe('Staff Guide - Staff Docs | Cable Creative Roleplay');
    expect(slugMeta.noindex).toBe(true);
    expect(slugMeta.isNotFound).toBe(false);
    expect(slugMeta.url).toBe(`${SITE_URL}/dashboard/staff-docs/staff-guide`);
  });

  test('public/sitemap.xml includes every indexable route in ROUTE_META without duplicates', () => {
    const sitemapPath = path.resolve(process.cwd(), 'public/sitemap.xml');
    const xml = fs.readFileSync(sitemapPath, 'utf-8');
    const locs = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]);

    expect(new Set(locs).size).toBe(locs.length);

    const expectedUrls = Object.entries(ROUTE_META)
      .filter(([, entry]) => !entry.noindex)
      .map(([route]) => (route === '/' ? `${SITE_URL}/` : `${SITE_URL}${route}`));

    expect(locs.sort()).toEqual(expectedUrls.sort());
  });
});
