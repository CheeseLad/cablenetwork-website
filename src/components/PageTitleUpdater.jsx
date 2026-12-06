import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ROUTE_META, getPageMeta } from '../config/pageMeta';

export const ROUTE_TITLES = Object.fromEntries(
  Object.entries(ROUTE_META).map(([route, meta]) => [route, meta.title])
);

function upsertMetaTag(attrName, attrValue, content) {
  let tag = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function removeMetaTag(attrName, attrValue) {
  const tag = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (tag) {
    tag.remove();
  }
}

function upsertCanonicalLink(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

const PageTitleUpdater = () => {
  const location = useLocation();

  useEffect(() => {
    const meta = getPageMeta(location.pathname);

    document.title = meta.fullTitle;
    upsertMetaTag('name', 'description', meta.description);
    upsertMetaTag('property', 'og:title', meta.ogTitle);
    upsertMetaTag('property', 'og:description', meta.description);
    upsertMetaTag('property', 'og:url', meta.url);
    upsertMetaTag('property', 'og:image', meta.image);
    upsertMetaTag('property', 'og:site_name', meta.siteName);
    upsertMetaTag('name', 'twitter:card', meta.twitterCard);
    upsertMetaTag('name', 'twitter:title', meta.ogTitle);
    upsertMetaTag('name', 'twitter:description', meta.description);
    upsertMetaTag('name', 'twitter:image', meta.image);
    upsertCanonicalLink(meta.url);

    if (meta.isNotFound) {
      upsertMetaTag('name', 'robots', 'noindex');
    } else {
      removeMetaTag('name', 'robots');
    }
  }, [location.pathname]);

  return null;
};

export default PageTitleUpdater;
