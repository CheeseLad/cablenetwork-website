import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSearch,
  faTimes,
  faFileLines,
  faCoins,
  faPuzzlePiece,
  faUsers,
  faCompass,
  faSpinner,
  faRightToBracket,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import { API_URL } from '../config/api';
import { DOCS, MOD_ID_DOCS } from '../config/docsConfig';
import { RP_GROUPS } from '../config/rpGroups';

const STATIC_PAGES = [
  { id: 'page-home', title: 'Home', section: 'Main page, stats, RP groups, leaderboard', url: '/', keywords: 'home stats leaderboard' },
  { id: 'page-economy', title: 'Item Shop Prices (Economy)', section: 'Searchable /buy and /sell item prices', url: '/economy', keywords: 'shop prices buy sell economy' },
  { id: 'page-mods', title: 'Workshop Mods', section: 'Full list of Steam Workshop mods used on the server', url: '/mods', keywords: 'steam workshop mods addons' },
  { id: 'page-staff', title: 'Staff Team', section: 'Meet our server owners, developers, and moderators', url: '/staff', keywords: 'staff admins moderators devs team' },
  { id: 'page-gallery', title: 'Gallery', section: 'Screenshots and media from Cable Creative Roleplay', url: '/gallery', keywords: 'photos screenshots pictures media' },
  { id: 'page-perm-gen', title: 'Permission Generator', section: 'Generate RocketMod / Unturned permission configs', url: '/permission-generator', keywords: 'permissions generator tool rocket' },
  { id: 'page-sign-gen', title: 'Sign Generator', section: 'Create rich-text formatted Unturned signs', url: '/sign-generator', keywords: 'sign generator text color tool' },
];

const QUICK_LINKS = [
  { id: 'quick-rules', title: 'Server Rules', section: 'Gameplay and roleplay rules', url: '/server-rules', category: 'pages' },
  { id: 'quick-commands', title: 'Commands', section: 'In-game commands and syntax guide', url: '/commands', category: 'pages' },
  { id: 'quick-economy', title: 'Item Shop Prices', section: 'Search /buy and /sell prices', url: '/economy', category: 'pages' },
  { id: 'quick-mod-ids', title: 'Mod IDs List', section: 'Item, vehicle, and asset IDs', url: '/mod-ids-list', category: 'pages' },
  { id: 'quick-donation', title: 'Donation Information', section: 'Details about donating to Cable Network', url: '/donation-info', category: 'pages' },
];

const DOC_ROUTE_MAP = {
  commands: '/commands',
  discordRules: '/discord-rules',
  serverRules: '/server-rules',
  bypasses: '/bypasses',
  donationInfo: '/donation-info',
  economyGuide: '/economy-guide',
  cryptoGuide: '/crypto-guide',
  modIdsList: '/mod-ids-list',
  unturnedIds: '/unturned-ids',
  blackMarket: '/black-market',
};

const EXCLUDED_SEARCH_DOCS = new Set(['privacyPolicy', 'termsOfService']);

const LOCAL_DOCS_ITEMS = Object.entries(DOCS)
  .filter(([key]) => !EXCLUDED_SEARCH_DOCS.has(key))
  .map(([key, doc]) => ({
    id: `local-doc-${doc.id}`,
    title: doc.title,
    section: doc.description,
    url: DOC_ROUTE_MAP[key] || `/${doc.id}`,
    keywords: `${doc.title} ${doc.description} ${doc.id}`,
    category: 'pages',
  }));

const LOCAL_MOD_DOC_ITEMS = Object.values(MOD_ID_DOCS).map((doc) => ({
  id: `local-mod-${doc.id}`,
  title: doc.name,
  section: `Mod IDs • Workshop #${doc.id}`,
  url: `/mod-ids/${doc.id}`,
  keywords: `${doc.name} ${doc.id} ${doc.slug} mod ids`,
  category: 'modIds',
}));

const LOCAL_RP_GROUP_ITEMS = RP_GROUPS.map((group) => ({
  id: `rp-group-${group.id}`,
  title: group.name,
  section: [group.badge || (group.owner ? `Leader: ${group.owner}` : ''), group.location]
    .filter(Boolean)
    .join(' • '),
  snippet: group.purpose || group.description || '',
  url: '/',
  keywords: `${group.name} ${group.owner || ''} ${group.location || ''} ${group.purpose || ''} ${group.description || ''} rp group`,
  category: 'groups',
}));

const ALL_LOCAL_PAGES = [...STATIC_PAGES.map((p) => ({ ...p, category: 'pages' })), ...LOCAL_DOCS_ITEMS];

const CATEGORY_META = {
  pages: { label: 'Pages & Guides', icon: faCompass },
  staffDocs: { label: 'Staff Docs', icon: faShieldHalved },
  docs: { label: 'Documentation', icon: faFileLines },
  economy: { label: 'Economy Items', icon: faCoins },
  modIds: { label: 'Mod IDs', icon: faPuzzlePiece },
  groups: { label: 'RP Groups', icon: faUsers },
};

const CATEGORY_ORDER = ['pages', 'staffDocs', 'docs', 'economy', 'modIds', 'groups'];

function filterLocalItems(items, queryLower, tokens, limit = 5) {
  const scored = [];
  for (const item of items) {
    const titleLower = item.title.toLowerCase();
    const haystack = `${titleLower} ${(item.section || '').toLowerCase()} ${(item.keywords || '').toLowerCase()}`;

    let matchesAll = true;
    for (const token of tokens) {
      if (!haystack.includes(token)) {
        matchesAll = false;
        break;
      }
    }
    if (!matchesAll) continue;

    let score = 10;
    if (titleLower === queryLower) score += 100;
    else if (titleLower.startsWith(queryLower)) score += 60;
    else if (titleLower.includes(queryLower)) score += 40;

    scored.push({ ...item, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ score, keywords, ...rest }) => rest);
}

const EMPTY_REMOTE = { query: '', docs: [], modIds: [], economy: [], staffDocs: [] };

export const SearchTrigger = ({ onClick, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Search site"
    title="Search site (Ctrl+K)"
    className={`cursor-pointer p-2 rounded-lg text-gray-500 hover:text-green-500 dark:text-[#a1a1aa] dark:hover:text-green-400 hover:bg-gray-100 dark:hover:bg-[#1a1a20] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 flex items-center justify-center ${className}`}
  >
    <FontAwesomeIcon icon={faSearch} className="w-5 h-5" aria-hidden="true" />
  </button>
);

const GlobalSearch = ({ isOpen, onOpen, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [remoteState, setRemoteState] = useState(EMPTY_REMOTE);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const trimmedQuery = query.trim();

  const closeModal = useCallback(() => {
    onClose();
    setQuery('');
    setActiveIndex(0);
    setRemoteState(EMPTY_REMOTE);
  }, [onClose]);

  const handleQueryChange = useCallback((nextValue) => {
    setQuery(nextValue);
    setActiveIndex(0);
  }, []);

  // Global Ctrl+K / Cmd+K and '/' shortcut
  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (isOpen) {
          closeModal();
        } else {
          onOpen();
        }
        return;
      }

      if (event.key === '/' && !isOpen) {
        const tag = event.target?.tagName?.toLowerCase();
        const isEditable =
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          event.target?.isContentEditable;
        if (!isEditable) {
          event.preventDefault();
          onOpen();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onOpen, closeModal]);

  // Focus input and lock body scroll when modal opens
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Fetch backend search results (debounced)
  useEffect(() => {
    if (!isOpen || trimmedQuery.length < 2) return undefined;

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/search?q=${encodeURIComponent(trimmedQuery)}&limit=6`,
          { signal: controller.signal, credentials: 'include' }
        );
        if (!response.ok) {
          throw new Error(`Search failed (${response.status})`);
        }
        const data = await response.json();
        setRemoteState({
          query: trimmedQuery,
          docs: Array.isArray(data?.results?.docs) ? data.results.docs : [],
          modIds: Array.isArray(data?.results?.modIds) ? data.results.modIds : [],
          economy: Array.isArray(data?.results?.economy) ? data.results.economy : [],
          staffDocs: Array.isArray(data?.results?.staffDocs) ? data.results.staffDocs : [],
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Global search error:', err);
          setRemoteState({ ...EMPTY_REMOTE, query: trimmedQuery });
        }
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedQuery, isOpen]);

  const loading = isOpen && trimmedQuery.length >= 2 && remoteState.query !== trimmedQuery;
  const remoteResults = remoteState.query === trimmedQuery ? remoteState : EMPTY_REMOTE;

  // Combine local + remote results into ordered category groups
  const groupedResults = useMemo(() => {
    if (!trimmedQuery) {
      return [{ key: 'pages', label: 'Quick Links', icon: faCompass, items: QUICK_LINKS }];
    }

    const queryLower = trimmedQuery.toLowerCase();
    const tokens = queryLower.split(/\s+/).filter(Boolean);

    const localPages = filterLocalItems(ALL_LOCAL_PAGES, queryLower, tokens, 5);
    const localModDocs = filterLocalItems(LOCAL_MOD_DOC_ITEMS, queryLower, tokens, 4);
    const localGroups = filterLocalItems(LOCAL_RP_GROUP_ITEMS, queryLower, tokens, 4);

    // Merge local mod doc title hits with backend mod-id section hits (dedupe by URL)
    const seenModUrls = new Set(remoteResults.modIds.map((r) => r.url));
    const mergedModIds = [
      ...localModDocs.filter((r) => !seenModUrls.has(r.url)),
      ...remoteResults.modIds,
    ].slice(0, 6);

    const buckets = {
      pages: localPages,
      staffDocs: remoteResults.staffDocs,
      docs: remoteResults.docs,
      economy: remoteResults.economy,
      modIds: mergedModIds,
      groups: localGroups,
    };

    return CATEGORY_ORDER
      .filter((key) => buckets[key] && buckets[key].length > 0)
      .map((key) => ({
        key,
        label: CATEGORY_META[key].label,
        icon: CATEGORY_META[key].icon,
        items: buckets[key],
      }));
  }, [trimmedQuery, remoteResults]);

  const flatResults = useMemo(
    () => groupedResults.flatMap((group) => group.items),
    [groupedResults]
  );

  const safeActiveIndex =
    flatResults.length > 0 ? Math.min(activeIndex, flatResults.length - 1) : 0;

  const selectResult = useCallback(
    (item) => {
      if (!item?.url) return;
      closeModal();
      navigate(item.url);
    },
    [closeModal, navigate]
  );

  // Scroll active item into view during keyboard navigation
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-search-index="${safeActiveIndex}"]`);
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [safeActiveIndex, isOpen]);

  const handleInputKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
      return;
    }

    if (flatResults.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const selected = flatResults[safeActiveIndex];
      if (selected) selectResult(selected);
    }
  };

  if (!isOpen) return null;

  let runningIndex = 0;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/60 backdrop-blur-xs"
      onClick={closeModal}
      role="dialog"
      aria-modal="true"
      aria-label="Global site search"
    >
            <div
              className="w-full max-w-2xl bg-white dark:bg-[#131316] border border-border rounded-xl shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Search input header */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
                <FontAwesomeIcon
                  icon={loading ? faSpinner : faSearch}
                  spin={loading}
                  className="w-4 h-4 text-green-500 shrink-0"
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Search docs, rules, economy items, mod IDs, RP groups..."
                  aria-label="Search the site"
                  className="w-full bg-transparent text-gray-900 dark:text-[#fafafa] placeholder-gray-400 dark:placeholder-[#71717a] text-base focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      handleQueryChange('');
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="cursor-pointer p-1 text-gray-400 hover:text-gray-700 dark:hover:text-[#fafafa]"
                  >
                    <FontAwesomeIcon icon={faTimes} className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close search"
                  className="cursor-pointer text-xs font-medium px-2 py-1 rounded border border-border text-gray-500 dark:text-[#a1a1aa] hover:text-gray-800 dark:hover:text-[#fafafa]"
                >
                  Close
                </button>
              </div>

              {/* Results list */}
              <div ref={listRef} className="max-h-[60vh] overflow-y-auto p-2">
                {flatResults.length === 0 ? (
                  <div className="py-12 text-center text-sm text-gray-500 dark:text-[#a1a1aa]">
                    {loading
                      ? 'Searching...'
                      : `No results found for "${query.trim()}".`}
                  </div>
                ) : (
                  groupedResults.map((group) => (
                    <div key={group.key} className="mb-2 last:mb-0">
                      <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#71717a] flex items-center gap-2">
                        <FontAwesomeIcon icon={group.icon} className="w-3 h-3" />
                        <span>{group.label}</span>
                      </div>
                      <ul role="listbox">
                        {group.items.map((item) => {
                          const currentIdx = runningIndex;
                          runningIndex += 1;
                          const isActive = currentIdx === safeActiveIndex;

                          return (
                            <li key={`${group.key}-${item.id}`} role="option" aria-selected={isActive}>
                              <button
                                type="button"
                                data-search-index={currentIdx}
                                onMouseEnter={() => setActiveIndex(currentIdx)}
                                onClick={() => selectResult(item)}
                                className={`cursor-pointer w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 transition-colors ${
                                  isActive
                                    ? 'bg-green-500/15 text-green-700 dark:text-green-400'
                                    : 'text-gray-800 dark:text-[#fafafa] hover:bg-gray-100 dark:hover:bg-[#1a1a20]'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="font-medium text-sm truncate">
                                    {item.title}
                                  </div>
                                  {item.section && (
                                    <div className="text-xs text-gray-500 dark:text-[#a1a1aa] truncate">
                                      {item.section}
                                    </div>
                                  )}
                                  {item.snippet && (
                                    <div className="text-xs text-gray-500 dark:text-[#71717a] line-clamp-1 mt-0.5">
                                      {item.snippet}
                                    </div>
                                  )}
                                </div>
                                {isActive && (
                                  <FontAwesomeIcon
                                    icon={faRightToBracket}
                                    className="w-3.5 h-3.5 shrink-0 opacity-70"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
    document.body
  );
};

export default GlobalSearch;
