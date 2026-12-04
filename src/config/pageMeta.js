import { DOCS } from './docsConfig.js';

export const SITE_NAME = 'Cable Creative Roleplay';
export const SITE_URL = 'https://cablenetwork.online';
export const DEFAULT_IMAGE = `${SITE_URL}/logo512.png`;
export const DEFAULT_DESCRIPTION =
  'Cable Creative Roleplay - An Unturned Creative Roleplay Experience Like No Other!';
export const DEFAULT_TWITTER_CARD = 'summary';

export const ROUTE_META = {
  '/': {
    title: 'Home',
    ogTitle: SITE_NAME,
    description:
      'Cable Creative Roleplay — An Unturned Creative Roleplay Experience Like No Other! View live server stats, player leaderboards, and join our community.',
  },
  '/economy': {
    title: 'Item Shop Prices',
    description:
      'Browse and search live Unturned item shop prices, buy/sell values, and economy listings on Cable Creative Roleplay.',
  },
  '/permission-generator': {
    title: 'Permission Generator',
    description:
      'Generate and configure Unturned permissions easily with the Cable Creative Roleplay Permission Generator.',
  },
  '/commands': {
    title: DOCS.commands.title,
    description: DOCS.commands.description,
  },
  '/donation-info': {
    title: DOCS.donationInfo.title,
    description: DOCS.donationInfo.description,
  },
  '/mods': {
    title: 'Workshop Mods',
    description:
      'Explore the full collection of Steam Workshop mods used on Cable Creative Roleplay Unturned servers.',
  },
  '/workshop': {
    title: 'Workshop Mods',
    description:
      'Explore the full collection of Steam Workshop mods used on Cable Creative Roleplay Unturned servers.',
  },
  '/server-rules': {
    title: DOCS.serverRules.title,
    description: DOCS.serverRules.description,
  },
  '/discord-rules': {
    title: DOCS.discordRules.title,
    description: DOCS.discordRules.description,
  },
  '/bypasses': {
    title: DOCS.bypasses.title,
    description: DOCS.bypasses.description,
  },
  '/staff': {
    title: 'Staff',
    description:
      'Meet the staff and administration team behind Cable Creative Roleplay.',
  },
  '/gallery': {
    title: 'Gallery',
    description:
      'View community screenshots and creative builds from Cable Creative Roleplay.',
  },
  '/economy-guide': {
    title: DOCS.economyGuide.title,
    description: DOCS.economyGuide.description,
  },
  '/crypto-guide': {
    title: DOCS.cryptoGuide.title,
    description: DOCS.cryptoGuide.description,
  },
};

export function normalizeRoutePath(pathname = '/') {
  const withoutQueryOrHash = pathname.split(/[?#]/)[0] || '/';
  return (withoutQueryOrHash.replace(/\/+$/, '') || '/').toLowerCase();
}

export function formatPageTitle(title) {
  if (!title) return SITE_NAME;
  if (title.includes(SITE_NAME)) return title;
  return `${title} | ${SITE_NAME}`;
}

export function getPageMeta(pathname = '/') {
  const normalizedPath = normalizeRoutePath(pathname);
  const entry = ROUTE_META[normalizedPath];

  if (!entry) {
    const notFoundTitle = formatPageTitle('Page Not Found');
    return {
      path: normalizedPath,
      title: 'Page Not Found',
      fullTitle: notFoundTitle,
      ogTitle: notFoundTitle,
      description: DEFAULT_DESCRIPTION,
      url: normalizedPath === '/' ? SITE_URL : `${SITE_URL}${normalizedPath}`,
      image: DEFAULT_IMAGE,
      twitterCard: DEFAULT_TWITTER_CARD,
      siteName: SITE_NAME,
    };
  }

  const fullTitle = formatPageTitle(entry.title);
  return {
    path: normalizedPath,
    title: entry.title,
    fullTitle,
    ogTitle: entry.ogTitle || fullTitle,
    description: entry.description || DEFAULT_DESCRIPTION,
    url: normalizedPath === '/' ? SITE_URL : `${SITE_URL}${normalizedPath}`,
    image: entry.image || DEFAULT_IMAGE,
    twitterCard: entry.twitterCard || DEFAULT_TWITTER_CARD,
    siteName: SITE_NAME,
  };
}
