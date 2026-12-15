const GITHUB_RAW_BASE = 'https://raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main';
const GITHUB_REPO_BASE = 'https://github.com/CheeseLad/cablenetwork-docs/blob/main';

const createModIdDoc = (workshopId, slug, name) => ({
  id: workshopId,
  slug,
  name,
  title: `${name} - Mod IDs`,
  description: `Unturned item, vehicle, and asset IDs for ${name} on Cable Creative Roleplay`,
  path: `mod-ids/${slug}.md`,
  docUrl: `${GITHUB_RAW_BASE}/mod-ids/${slug}.md`,
  githubUrl: `${GITHUB_REPO_BASE}/mod-ids/${slug}.md`,
  workshopUrl: `https://steamcommunity.com/sharedfiles/filedetails/?id=${workshopId}`
});

export const MOD_ID_DOCS = {
  '3852231315': createModIdDoc('3852231315', 'administrator-sit-ui', 'Administrator Sit UI'),
  '3711646503': createModIdDoc('3711646503', 'california-2-assets', 'California 2 Assets'),
  '3829046137': createModIdDoc('3829046137', 'ccrp-npcs', 'CCRP NPCs'),
  '3852306395': createModIdDoc('3852306395', 'ccrp-washington-map-2-0', 'CCRP Washington map 2.0'),
  '2741976114': createModIdDoc('2741976114', 'city-expansion-2', "City Expansion 2 (Fixed ID's)"),
  '1717095606': createModIdDoc('1717095606', 'creator-tools', 'Creator Tools'),
  '2336509758': createModIdDoc('2336509758', 'downtown-expansion-08-03-2026', 'Downtown Expansion 08.03.2026'),
  '2219704835': createModIdDoc('2219704835', 'furniture-reupload', 'Furniture Reupload'),
  '3766104126': createModIdDoc('3766104126', 'gotti-x-vesyn-money-pack', 'Gotti X Vesyn Money Pack'),
  '1753131903': createModIdDoc('1753131903', 'hawaii-assets', 'Hawaii Assets'),
  '1889266126': createModIdDoc('1889266126', 'invisible-backpack-mod', 'Invisible Backpack Mod'),
  '2812497760': createModIdDoc('2812497760', 'large-n-lazy-object-pack-v-1-0-5', "[MILITARY & MORE!] Large N' Lazy Object Pack | V 1.0.5"),
  '3587307200': createModIdDoc('3587307200', 'mark-furniture-mod', 'Mark Furniture Mod'),
  '2847551833': createModIdDoc('2847551833', 'modern-weapons-armory-3-0', '[Poland Update 3.7.1]Modern Weapons Armory 3.0'),
  '1232252658': createModIdDoc('1232252658', 'more-farming-mod', 'More Farming Mod'),
  '3829352782': createModIdDoc('3829352782', 'multiple-structure-re-upload', 'Multiple Structure Re-Upload'),
  '3826186570': createModIdDoc('3826186570', 'multis-food-re-upload', "Multi's Food Re-Upload"),
  '2261423341': createModIdDoc('2261423341', 'nylexs-liferp-content', "Nylex's LifeRP Content"),
  '3823175498': createModIdDoc('3823175498', 'ogndrugs-re-upload', 'OGNDrugs Re-Upload'),
  '3364119515': createModIdDoc('3364119515', 'origami-motors', 'Origami Motors'),
  '2255493841': createModIdDoc('2255493841', 'prison-expansion', 'Prison Expansion'),
  '2155617699': createModIdDoc('2155617699', 'rantzzzs-suit-mod', "RantzZz's Suit Mod [3.28+]"),
  '2398410955': createModIdDoc('2398410955', 'residential-expansion', 'Residential Expansion'),
  '3567498057': createModIdDoc('3567498057', 'simple-vehicles', 'Simple Vehicles [Update 3 Out now!]'),
  '2069342497': createModIdDoc('2069342497', 'survivors-expansion', "Survivor's Expansion"),
  '3234810123': createModIdDoc('3234810123', 'the-traffic-cone-mod', 'The Traffic Cone Mod'),
  '3392401253': createModIdDoc('3392401253', 'turtles-storages', "Turtle's Storages (Safes, Chests, Lockers)"),
  '2733414838': createModIdDoc('2733414838', 'tyrants-camping-mod', "Tyrant's Camping mod"),
  '3849879019': createModIdDoc('3849879019', 'uvantagefurniture-ccrp', 'UVantageFurniture CCRP'),
  '2972744435': createModIdDoc('2972744435', 'vanilla-architecture-by-jp-beta', 'Vanilla Architecture by Jp BETA'),
  '2365700338': createModIdDoc('2365700338', 'vanilla-vehicles-2-r', 'Vanilla Vehicles 2 R.'),
  '3763565629': createModIdDoc('3763565629', 've-clothing-more', 'VE Clothing +More'),
  '2528363491': createModIdDoc('2528363491', 'wind-vehicles', 'Wind Vehicles')
};

const MOD_ID_SLUG_ALIASES = {
  'ccrp-washington-map': '3852306395',
  'furniture-mod': '3587307200',
  'uvantage-furniture': '3849879019',
  'vanilla-architecture-by-jp': '2972744435'
};

const MOD_ID_DOCS_BY_SLUG = Object.values(MOD_ID_DOCS).reduce((acc, doc) => {
  acc[doc.slug] = doc;
  return acc;
}, {});

export function getModIdDoc(identifier) {
  if (!identifier) return null;
  const key = String(identifier).trim().toLowerCase().replace(/\.md$/, '');
  if (MOD_ID_DOCS[key]) return MOD_ID_DOCS[key];
  if (MOD_ID_DOCS_BY_SLUG[key]) return MOD_ID_DOCS_BY_SLUG[key];
  if (MOD_ID_SLUG_ALIASES[key]) return MOD_ID_DOCS[MOD_ID_SLUG_ALIASES[key]];
  return null;
}

export const DOCS = {
  commands: {
    id: 'commands',
    title: 'Commands',
    description: 'In-game commands and syntax guide for Cable Network',
    path: 'crp-info/commands.md',
    docUrl: `${GITHUB_RAW_BASE}/crp-info/commands.md`,
    githubUrl: `${GITHUB_REPO_BASE}/crp-info/commands.md`
  },
  discordRules: {
    id: 'discord-rules',
    title: 'Discord Rules',
    description: 'Official rules and guidelines for our Discord community',
    path: 'other-info/discord-rules.md',
    docUrl: `${GITHUB_RAW_BASE}/other-info/discord-rules.md`,
    githubUrl: `${GITHUB_REPO_BASE}/other-info/discord-rules.md`
  },
  serverRules: {
    id: 'server-rules',
    title: 'Server Rules',
    description: 'Official gameplay and roleplay rules for Cable Creative Roleplay',
    path: 'crp-info/server-rules.md',
    docUrl: `${GITHUB_RAW_BASE}/crp-info/server-rules.md`,
    githubUrl: `${GITHUB_REPO_BASE}/crp-info/server-rules.md`
  },
  bypasses: {
    id: 'bypasses',
    title: 'Bypasses Guide',
    description: 'Bypasses guide for Cable Creative Roleplay',
    path: 'crp-info/bypasses.md',
    docUrl: `${GITHUB_RAW_BASE}/crp-info/bypasses.md`,
    githubUrl: `${GITHUB_REPO_BASE}/crp-info/bypasses.md`
  },
  donationInfo: {
    id: 'donation-info',
    title: 'Donation Information',
    description: 'Details about donating to Cable Network',
    path: 'crp-info/donation-info.md',
    docUrl: `${GITHUB_RAW_BASE}/crp-info/donation-info.md`,
    githubUrl: `${GITHUB_REPO_BASE}/crp-info/donation-info.md`
  },
  economyGuide: {
    id: 'economy-guide',
    title: 'Economy Guide',
    description: 'Guide to the in-game economy for Cable Creative Roleplay',
    path: 'crp-info/economy-guide.md',
    docUrl: `${GITHUB_RAW_BASE}/crp-info/economy-guide.md`,
    githubUrl: `${GITHUB_REPO_BASE}/crp-info/economy-guide.md`
  },
  cryptoGuide: {
    id: 'crypto-guide',
    title: 'Cryptocurrency Guide',
    description: 'Guide to the in-game cryptocurrency system for Cable Creative Roleplay',
    path: 'crp-info/crypto-guide.md',
    docUrl: `${GITHUB_RAW_BASE}/crp-info/crypto-guide.md`,
    githubUrl: `${GITHUB_REPO_BASE}/crp-info/crypto-guide.md`
  },
  modIdsList: {
    id: 'mod-ids-list',
    title: 'Mod IDs List',
    description: 'List of all IDs from the workshop mods used on Cable Creative Roleplay',
    path: 'crp-info/mod-ids-list.md',
    docUrl: `${GITHUB_RAW_BASE}/crp-info/mod-ids-list.md`,
    githubUrl: `${GITHUB_REPO_BASE}/crp-info/mod-ids-list.md`
  },
  unturnedIds: {
    id: 'unturned-ids',
    title: 'Unturned IDs List',
    description: 'List of Unturned item and vehicle IDs.',
    path: 'other-info/unturned-ids.md',
    docUrl: `${GITHUB_RAW_BASE}/other-info/unturned-ids.md`,
    githubUrl: `${GITHUB_REPO_BASE}/other-info/unturned-ids.md`
  },
  blackMarket: {
    id: 'black-market',
    title: 'Black Market',
    description: 'Black Market information and guide for Cable Creative Roleplay',
    path: 'crp-info/black-market.md',
    docUrl: `${GITHUB_RAW_BASE}/crp-info/black-market.md`,
    githubUrl: `${GITHUB_REPO_BASE}/crp-info/black-market.md`
  },
  privacyPolicy: {
    id: 'privacy-policy',
    title: 'Privacy Policy',
    description: 'Privacy Policy for Cable Creative Roleplay - how we handle website analytics, server logs, local storage, and third-party services.',
    path: 'other-info/privacy-policy.md',
    docUrl: `${GITHUB_RAW_BASE}/other-info/privacy-policy.md`,
    githubUrl: `${GITHUB_REPO_BASE}/other-info/privacy-policy.md`
  },
  termsOfService: {
    id: 'terms-of-service',
    title: 'Terms of Service',
    description: 'Terms of Service for Cable Creative Roleplay - acceptable use, disclaimers, donations, and community guidelines.',
    path: 'other-info/terms-of-service.md',
    docUrl: `${GITHUB_RAW_BASE}/other-info/terms-of-service.md`,
    githubUrl: `${GITHUB_REPO_BASE}/other-info/terms-of-service.md`
  }
};

// Backwards-compatibility alias
export const GOOGLE_DOCS = DOCS;

export default DOCS;
