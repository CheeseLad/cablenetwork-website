import { DOCS, MOD_ID_DOCS, getModIdDoc } from './docsConfig.js';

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
      'Cable Creative Roleplay - An Unturned Creative Roleplay Experience Like No Other! View live server stats, player leaderboards, and join our community.',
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
  '/sign-generator': {
    title: 'Sign Generator',
    description:
      'Design formatted Unturned signs with live sign previews, rich text colors, gradients, and character limit tracking.',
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
      'Explore the full collection of Steam Workshop mods used on Cable Creative Roleplay.',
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
  '/login': {
    title: 'Login',
    description:
      'Sign in with Steam to access your Cable Creative Roleplay dashboard.',
    noindex: true,
  },
  '/dashboard/staff-docs': {
    title: 'Staff Docs',
    description:
      'Staff documentation and resources for Cable Creative Roleplay.',
    noindex: true,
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
  '/mod-ids-list': {
    title: DOCS.modIdsList.title,
    description: DOCS.modIdsList.description,
  },
  '/unturned-ids': {
    title: DOCS.unturnedIds.title,
    description: DOCS.unturnedIds.description,
  },
  '/black-market': {
    title: DOCS.blackMarket.title,
    description: DOCS.blackMarket.description,
  },
  '/privacy-policy': {
    title: DOCS.privacyPolicy.title,
    description: DOCS.privacyPolicy.description,
  },
  '/terms-of-service': {
    title: DOCS.termsOfService.title,
    description: DOCS.termsOfService.description,
  },
  ...Object.fromEntries(
    Object.values(MOD_ID_DOCS).map((doc) => [
      `/mod-ids/${doc.id}`,
      {
        title: doc.title,
        description: doc.description,
      },
    ])
  ),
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

function formatStaffDocSlugTitle(slug) {
  return String(slug || '')
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function getPageMeta(pathname = '/') {
  const normalizedPath = normalizeRoutePath(pathname);
  let entry = ROUTE_META[normalizedPath];

  if (!entry && normalizedPath.startsWith('/mod-ids/')) {
    const modIdentifier = normalizedPath.slice('/mod-ids/'.length);
    const modDoc = getModIdDoc(modIdentifier);
    if (modDoc) {
      entry = {
        title: modDoc.title,
        description: modDoc.description,
      };
    }
  }

  if (!entry && normalizedPath.startsWith('/dashboard/staff-docs/')) {
    const slug = normalizedPath.slice('/dashboard/staff-docs/'.length);
    if (/^[a-z0-9-]+$/i.test(slug)) {
      const docTitle = formatStaffDocSlugTitle(slug);
      entry = {
        title: docTitle ? `${docTitle} - Staff Docs` : 'Staff Docs',
        description:
          'Staff documentation and resources for Cable Creative Roleplay.',
        noindex: true,
      };
    }
  }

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
      noindex: true,
      isNotFound: true,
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
    noindex: Boolean(entry.noindex),
    isNotFound: false,
  };
}
