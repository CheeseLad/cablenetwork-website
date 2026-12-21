const axios = require('axios');

const GITHUB_RAW_BASE = 'https://raw.githubusercontent.com/CheeseLad/cablenetwork-docs/main';

const DOC_SOURCES = [
  { id: 'commands', title: 'Commands', route: '/commands', path: 'crp-info/commands.md', category: 'docs' },
  { id: 'server-rules', title: 'Server Rules', route: '/server-rules', path: 'crp-info/server-rules.md', category: 'docs' },
  { id: 'discord-rules', title: 'Discord Rules', route: '/discord-rules', path: 'other-info/discord-rules.md', category: 'docs' },
  { id: 'bypasses', title: 'Bypasses Guide', route: '/bypasses', path: 'crp-info/bypasses.md', category: 'docs' },
  { id: 'donation-info', title: 'Donation Information', route: '/donation-info', path: 'crp-info/donation-info.md', category: 'docs' },
  { id: 'economy-guide', title: 'Economy Guide', route: '/economy-guide', path: 'crp-info/economy-guide.md', category: 'docs' },
  { id: 'crypto-guide', title: 'Cryptocurrency Guide', route: '/crypto-guide', path: 'crp-info/crypto-guide.md', category: 'docs' },
  { id: 'mod-ids-list', title: 'Mod IDs List', route: '/mod-ids-list', path: 'crp-info/mod-ids-list.md', category: 'docs' },
  { id: 'unturned-ids', title: 'Unturned IDs List', route: '/unturned-ids', path: 'other-info/unturned-ids.md', category: 'docs' },
  { id: 'black-market', title: 'Black Market', route: '/black-market', path: 'crp-info/black-market.md', category: 'docs' }
];

const MOD_ID_SOURCES = [
  ['3852231315', 'administrator-sit-ui', 'Administrator Sit UI'],
  ['3711646503', 'california-2-assets', 'California 2 Assets'],
  ['3829046137', 'ccrp-npcs', 'CCRP NPCs'],
  ['3852306395', 'ccrp-washington-map-2-0', 'CCRP Washington map 2.0'],
  ['2741976114', 'city-expansion-2', "City Expansion 2 (Fixed ID's)"],
  ['1717095606', 'creator-tools', 'Creator Tools'],
  ['2336509758', 'downtown-expansion-08-03-2026', 'Downtown Expansion 08.03.2026'],
  ['2219704835', 'furniture-reupload', 'Furniture Reupload'],
  ['3766104126', 'gotti-x-vesyn-money-pack', 'Gotti X Vesyn Money Pack'],
  ['1753131903', 'hawaii-assets', 'Hawaii Assets'],
  ['1889266126', 'invisible-backpack-mod', 'Invisible Backpack Mod'],
  ['2812497760', 'large-n-lazy-object-pack-v-1-0-5', "[MILITARY & MORE!] Large N' Lazy Object Pack | V 1.0.5"],
  ['3587307200', 'mark-furniture-mod', 'Mark Furniture Mod'],
  ['2847551833', 'modern-weapons-armory-3-0', '[Poland Update 3.7.1]Modern Weapons Armory 3.0'],
  ['1232252658', 'more-farming-mod', 'More Farming Mod'],
  ['3829352782', 'multiple-structure-re-upload', 'Multiple Structure Re-Upload'],
  ['3826186570', 'multis-food-re-upload', "Multi's Food Re-Upload"],
  ['2261423341', 'nylexs-liferp-content', "Nylex's LifeRP Content"],
  ['3823175498', 'ogndrugs-re-upload', 'OGNDrugs Re-Upload'],
  ['3364119515', 'origami-motors', 'Origami Motors'],
  ['2255493841', 'prison-expansion', 'Prison Expansion'],
  ['2155617699', 'rantzzzs-suit-mod', "RantzZz's Suit Mod [3.28+]"],
  ['2398410955', 'residential-expansion', 'Residential Expansion'],
  ['3567498057', 'simple-vehicles', 'Simple Vehicles [Update 3 Out now!]'],
  ['2069342497', 'survivors-expansion', "Survivor's Expansion"],
  ['3234810123', 'the-traffic-cone-mod', 'The Traffic Cone Mod'],
  ['3392401253', 'turtles-storages', "Turtle's Storages (Safes, Chests, Lockers)"],
  ['2733414838', 'tyrants-camping-mod', "Tyrant's Camping mod"],
  ['3849879019', 'uvantagefurniture-ccrp', 'UVantageFurniture CCRP'],
  ['2972744435', 'vanilla-architecture-by-jp-beta', 'Vanilla Architecture by Jp BETA'],
  ['2365700338', 'vanilla-vehicles-2-r', 'Vanilla Vehicles 2 R.'],
  ['3763565629', 've-clothing-more', 'VE Clothing +More'],
  ['2528363491', 'wind-vehicles', 'Wind Vehicles']
].map(([id, slug, name]) => ({
  id: `mod-${id}`,
  title: `${name} - Mod IDs`,
  route: `/mod-ids/${id}`,
  path: `mod-ids/${slug}.md`,
  category: 'modIds'
}));

const ALL_DOC_SOURCES = [...DOC_SOURCES, ...MOD_ID_SOURCES];

// Mirrors src/utils/markdownAnchors.js so section links scroll to exact heading IDs.
function slugifyHeading(text) {
  if (!text) return '';
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

function stripMarkdownInline(text) {
  return String(text || '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__|\*|_|~~)/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanLineForIndex(line) {
  const trimmed = line.trim();
  if (!trimmed) return '';
  // Skip markdown table separator rows like | --- | --- |
  if (/^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(trimmed)) {
    return '';
  }
  if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
    return trimmed
      .slice(1, -1)
      .split('|')
      .map((cell) => stripMarkdownInline(cell))
      .filter(Boolean)
      .join(' — ');
  }
  return stripMarkdownInline(trimmed.replace(/^[-*+>]\s+/, ''));
}

function parseMarkdownSections(markdown, source) {
  const lines = String(markdown || '').split(/\r?\n/);
  const slugCounts = new Map();
  const sections = [];

  let currentHeading = '';
  let currentSlug = '';
  let currentLines = [];
  let inCodeFence = false;

  const flushSection = () => {
    const cleanedLines = currentLines.map(cleanLineForIndex).filter(Boolean);
    if (!currentHeading && cleanedLines.length === 0) return;

    const text = cleanedLines.join('\n');
    sections.push({
      id: `${source.id}${currentSlug ? `#${currentSlug}` : ''}`,
      docTitle: source.title,
      section: currentHeading || source.title,
      url: currentSlug ? `${source.route}#${currentSlug}` : source.route,
      category: source.category,
      lines: cleanedLines,
      text,
      titleLower: source.title.toLowerCase(),
      sectionLower: (currentHeading || source.title).toLowerCase(),
      textLower: text.toLowerCase()
    });
  };

  for (const rawLine of lines) {
    if (/^\s*```/.test(rawLine)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) {
      currentLines.push(rawLine);
      continue;
    }

    const headingMatch = rawLine.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (headingMatch) {
      flushSection();
      const plainHeading = stripMarkdownInline(headingMatch[2]);
      const baseSlug = slugifyHeading(plainHeading);
      let uniqueSlug = '';
      if (baseSlug) {
        const count = slugCounts.get(baseSlug) || 0;
        slugCounts.set(baseSlug, count + 1);
        uniqueSlug = count === 0 ? baseSlug : `${baseSlug}-${count}`;
      }
      currentHeading = plainHeading;
      currentSlug = uniqueSlug;
      currentLines = [];
    } else {
      currentLines.push(rawLine);
    }
  }

  flushSection();
  return sections;
}

async function fetchWithConcurrency(items, concurrency, worker) {
  const results = [];
  let index = 0;

  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (index < items.length) {
      const current = index;
      index += 1;
      results[current] = await worker(items[current]);
    }
  });

  await Promise.all(runners);
  return results;
}

async function buildDocsSearchIndex({ timeoutMs = 10000, logger } = {}) {
  const chunksPerDoc = await fetchWithConcurrency(ALL_DOC_SOURCES, 6, async (source) => {
    const url = `${GITHUB_RAW_BASE}/${source.path}`;
    try {
      const response = await axios.get(url, {
        timeout: timeoutMs,
        responseType: 'text',
        transformResponse: [(data) => data]
      });
      return parseMarkdownSections(response.data, source);
    } catch (err) {
      if (logger) {
        logger.warn('Failed to index markdown document', { docId: source.id, path: source.path, err });
      }
      return [];
    }
  });

  return chunksPerDoc.flat();
}

function buildSnippet(entry, queryLower, tokens) {
  // Prefer the best matching individual line (great for Mod IDs / Unturned IDs tables)
  if (entry.lines.length > 0) {
    let bestLine = null;
    let bestHits = 0;

    for (const line of entry.lines) {
      const lower = line.toLowerCase();
      if (lower.includes(queryLower)) {
        bestLine = line;
        break;
      }
      let hits = 0;
      for (const token of tokens) {
        if (lower.includes(token)) hits += 1;
      }
      if (hits > bestHits) {
        bestHits = hits;
        bestLine = line;
      }
    }

    if (bestLine) {
      if (bestLine.length <= 160) return bestLine;
      const idx = bestLine.toLowerCase().indexOf(tokens[0] || queryLower);
      const start = Math.max(0, idx - 45);
      const end = Math.min(bestLine.length, start + 155);
      return `${start > 0 ? '…' : ''}${bestLine.slice(start, end).trim()}${end < bestLine.length ? '…' : ''}`;
    }
  }

  const fallback = entry.text.replace(/\s+/g, ' ').trim();
  return fallback.length > 155 ? `${fallback.slice(0, 155).trim()}…` : fallback;
}

function scoreEntry(entry, queryLower, tokens) {
  let score = 0;

  // All tokens must appear somewhere across title, section, or text
  for (const token of tokens) {
    const inTitle = entry.titleLower.includes(token);
    const inSection = entry.sectionLower.includes(token);
    const inText = entry.textLower.includes(token);
    if (!inTitle && !inSection && !inText) {
      return 0;
    }
    if (inTitle) score += 25;
    if (inSection) score += 20;
    if (inText) score += 8;
  }

  if (entry.titleLower.includes(queryLower)) score += 45;
  if (entry.sectionLower.includes(queryLower)) score += 35;
  if (entry.textLower.includes(queryLower)) score += 20;

  return score;
}

function searchSectionEntries(entries, query, { limit = 8 } = {}) {
  const queryLower = query.trim().toLowerCase();
  const tokens = queryLower.split(/\s+/).filter(Boolean);
  if (tokens.length === 0 || !Array.isArray(entries)) {
    return [];
  }

  const matches = [];
  for (const entry of entries) {
    const score = scoreEntry(entry, queryLower, tokens);
    if (score <= 0) continue;

    matches.push({
      id: entry.id,
      title: entry.docTitle,
      section: entry.section !== entry.docTitle ? entry.section : '',
      snippet: buildSnippet(entry, queryLower, tokens),
      url: entry.url,
      category: entry.category,
      score
    });
  }

  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ score, ...rest }) => rest);
}

function searchDocEntries(entries, query, { limitPerCategory = 8 } = {}) {
  const queryLower = query.trim().toLowerCase();
  const tokens = queryLower.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return { docs: [], modIds: [] };
  }

  const docsMatches = [];
  const modIdsMatches = [];

  for (const entry of entries) {
    const score = scoreEntry(entry, queryLower, tokens);
    if (score <= 0) continue;

    const match = {
      id: entry.id,
      title: entry.docTitle,
      section: entry.section !== entry.docTitle ? entry.section : '',
      snippet: buildSnippet(entry, queryLower, tokens),
      url: entry.url,
      category: entry.category,
      score
    };

    if (entry.category === 'modIds') {
      modIdsMatches.push(match);
    } else {
      docsMatches.push(match);
    }
  }

  const sortAndTrim = (list) =>
    list
      .sort((a, b) => b.score - a.score)
      .slice(0, limitPerCategory)
      .map(({ score, ...rest }) => rest);

  return {
    docs: sortAndTrim(docsMatches),
    modIds: sortAndTrim(modIdsMatches)
  };
}

function searchEconomyItems(items, query, { limit = 8 } = {}) {
  const queryLower = query.trim().toLowerCase();
  const tokens = queryLower.split(/\s+/).filter(Boolean);
  if (tokens.length === 0 || !Array.isArray(items)) {
    return [];
  }

  const matches = [];
  for (const item of items) {
    const idStr = String(item.Id ?? '').toLowerCase();
    const nameStr = String(item.ItemName ?? '');
    const nameLower = nameStr.toLowerCase();

    let score = 0;
    if (idStr === queryLower) {
      score += 120;
    } else if (idStr.startsWith(queryLower)) {
      score += 60;
    }

    if (nameLower === queryLower) {
      score += 100;
    } else if (nameLower.startsWith(queryLower)) {
      score += 55;
    } else if (nameLower.includes(queryLower)) {
      score += 35;
    }

    if (score === 0) {
      let allMatch = true;
      for (const token of tokens) {
        if (nameLower.includes(token) || idStr.includes(token)) {
          score += 15;
        } else {
          allMatch = false;
          break;
        }
      }
      if (!allMatch) continue;
    }

    const parts = [`ID ${item.Id}`];
    if (item.Selling != null && Number(item.Selling) > 0) parts.push(`Buy: $${item.Selling}`);
    if (item.Buying != null && Number(item.Buying) > 0) parts.push(`Sell: $${item.Buying}`);

    matches.push({
      id: `item-${item.Id}`,
      title: nameStr || `Item ${item.Id}`,
      section: parts.join(' • '),
      snippet: '',
      url: `/economy?search=${encodeURIComponent(nameStr || String(item.Id))}`,
      category: 'economy',
      score
    });
  }

  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ score, ...rest }) => rest);
}

module.exports = {
  buildDocsSearchIndex,
  parseMarkdownSections,
  searchSectionEntries,
  searchDocEntries,
  searchEconomyItems
};
