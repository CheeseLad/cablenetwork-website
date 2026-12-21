import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSearch, faSpinner, faTimes } from '@fortawesome/free-solid-svg-icons';
import PageHeader from './PageHeader';
import Button from './Button';
import DocViewer from './DocViewer';
import { useOptionalAuth } from '../context/AuthContext';
import {
  fetchStaffDocsAccess,
  getSteamLoginUrl,
  logoutSteamSession,
} from '../utils/steamAuth';
import { fetchStaffDocsList, fetchStaffDoc, searchStaffDocs } from '../utils/staffDocs';

const StaffDocsPage = () => {
  const { slug: routeSlug } = useParams();
  const navigate = useNavigate();
  const auth = useOptionalAuth();
  const [accessState, setAccessState] = useState({
    loading: true,
    authorized: false,
    status: null,
    user: null,
    error: null,
  });
  const [reloadTick, setReloadTick] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(null);

  const [docsListState, setDocsListState] = useState({
    loading: false,
    docs: [],
    error: null,
  });
  const [docsReloadTick, setDocsReloadTick] = useState(0);

  const [activeDocState, setActiveDocState] = useState({
    loading: false,
    slug: null,
    title: null,
    content: '',
    error: null,
  });
  const [docReloadTick, setDocReloadTick] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchActiveIndex, setSearchActiveIndex] = useState(0);
  const [searchState, setSearchState] = useState({
    query: '',
    loading: false,
    results: [],
    error: null,
  });
  const searchContainerRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    fetchStaffDocsAccess({ signal: controller.signal })
      .then((result) => {
        setAccessState({
          loading: false,
          authorized: result.authorized,
          status: result.status,
          user: result.user,
          error: result.error,
        });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setAccessState({
          loading: false,
          authorized: false,
          status: 500,
          user: null,
          error: err.message || 'Unable to verify access right now.',
        });
      });

    return () => controller.abort();
  }, [reloadTick]);

  useEffect(() => {
    if (!accessState.authorized) return;

    const controller = new AbortController();
    setDocsListState((prev) => ({ ...prev, loading: true, error: null }));

    fetchStaffDocsList({ signal: controller.signal })
      .then((docs) => {
        setDocsListState({
          loading: false,
          docs,
          error: null,
        });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setDocsListState({
          loading: false,
          docs: [],
          error: err.message || 'Unable to load staff docs list.',
        });
      });

    return () => controller.abort();
  }, [accessState.authorized, docsReloadTick]);

  const activeSlug = routeSlug || docsListState.docs[0]?.slug || null;

  useEffect(() => {
    if (!accessState.authorized || !activeSlug) return;

    const controller = new AbortController();
    setActiveDocState((prev) => ({
      ...prev,
      loading: true,
      slug: activeSlug,
      error: null,
    }));

    fetchStaffDoc(activeSlug, { signal: controller.signal })
      .then((doc) => {
        setActiveDocState({
          loading: false,
          slug: doc.slug,
          title: doc.title,
          content: doc.content,
          error: null,
        });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setActiveDocState({
          loading: false,
          slug: activeSlug,
          title: null,
          content: '',
          error: err.message || 'Unable to load staff document.',
        });
      });

    return () => controller.abort();
  }, [accessState.authorized, activeSlug, docReloadTick]);

  const trimmedSearchQuery = searchQuery.trim();

  useEffect(() => {
    if (!accessState.authorized) return undefined;
    if (trimmedSearchQuery.length < 2) {
      setSearchState({ query: '', loading: false, results: [], error: null });
      return undefined;
    }

    const controller = new AbortController();
    setSearchState((prev) => ({ ...prev, loading: true, error: null }));

    const timer = setTimeout(() => {
      searchStaffDocs(trimmedSearchQuery, { limit: 10, signal: controller.signal })
        .then((results) => {
          setSearchState({
            query: trimmedSearchQuery,
            loading: false,
            results,
            error: null,
          });
          setSearchActiveIndex(0);
        })
        .catch((err) => {
          if (err.name === 'AbortError') return;
          setSearchState({
            query: trimmedSearchQuery,
            loading: false,
            results: [],
            error: err.message || 'Unable to search staff docs.',
          });
        });
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [accessState.authorized, trimmedSearchQuery]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target)
      ) {
        setSearchOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const handleSelectSearchResult = (item) => {
    if (!item?.url) return;
    setSearchOpen(false);
    navigate(item.url);
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setSearchOpen(false);
      return;
    }

    if (!searchOpen || searchState.results.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSearchActiveIndex((prev) => (prev + 1) % searchState.results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSearchActiveIndex(
        (prev) => (prev - 1 + searchState.results.length) % searchState.results.length
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const selected = searchState.results[searchActiveIndex];
      if (selected) handleSelectSearchResult(selected);
    }
  };

  const handleRetry = () => {
    setAccessState((prev) => ({ ...prev, loading: true, error: null }));
    setReloadTick((tick) => tick + 1);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await logoutSteamSession();
      if (auth) {
        navigate('/', { replace: true });
        auth.clearSession();
      }
      setAccessState({
        loading: false,
        authorized: false,
        status: 401,
        user: null,
        error: 'Authentication required',
      });
    } catch (err) {
      setSignOutError(err?.message || 'Unable to sign out right now. Please try again.');
    } finally {
      setSigningOut(false);
    }
  };

  if (accessState.loading) {
    return (
      <div className="bg-white dark:bg-[#09090b] min-h-[50vh] flex items-center justify-center px-4 py-24 transition-colors duration-200">
        <p
          role="status"
          className="text-center text-sm text-gray-600 dark:text-[#a1a1aa]"
        >
          Verifying Steam session…
        </p>
      </div>
    );
  }

  if (!accessState.authorized) {
    const isUnauthenticated = accessState.status === 401;
    const isForbidden = accessState.status === 403;

    return (
      <div className="bg-white dark:bg-[#09090b] py-8 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4">
          <PageHeader
            title={isForbidden ? 'Access Denied' : 'Sign In Required'}
            subtitle={
              isForbidden
                ? 'Your Steam account is not authorized to view Staff Docs.'
                : isUnauthenticated
                  ? 'Please sign in with an authorized Steam account to view Staff Docs.'
                  : 'We could not verify your access to Staff Docs.'
            }
          />

          <div className="max-w-md mx-auto rounded-xl border border-gray-200 dark:border-[#27272a] bg-gray-50 dark:bg-[#131316] p-8 text-center shadow-sm space-y-4">
            {isForbidden && accessState.user?.steamId && (
              <p className="text-xs font-mono text-gray-500 dark:text-[#a1a1aa]">
                Signed in as {accessState.user.personaName || 'Steam User'} ({accessState.user.steamId})
              </p>
            )}

            {!isUnauthenticated && !isForbidden && accessState.error && (
              <p className="text-sm text-red-600 dark:text-red-400">{accessState.error}</p>
            )}

            {signOutError && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {signOutError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3">
              {isUnauthenticated && (
                <>
                  <Button href={getSteamLoginUrl('/dashboard/staff-docs')} variant="primary">
                    Sign in through Steam
                  </Button>
                  <Button to="/" variant="subtle">
                    Return Home
                  </Button>
                </>
              )}

              {isForbidden && (
                <>
                  <Button variant="subtle" onClick={handleSignOut} disabled={signingOut}>
                    {signingOut ? 'Signing out…' : 'Sign Out'}
                  </Button>
                  <Button to="/" variant="primary">
                    Return Home
                  </Button>
                </>
              )}

              {!isUnauthenticated && !isForbidden && (
                <Button variant="primary" onClick={handleRetry}>
                  Retry
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeDocMeta = docsListState.docs.find((doc) => doc.slug === activeSlug);
  const pageTitle = activeDocState.title || activeDocMeta?.title || 'Staff Docs';
  const showSearchDropdown = searchOpen && trimmedSearchQuery.length >= 2;

  return (
    <div className="bg-white dark:bg-[#09090b] py-8 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4">
        <PageHeader
          title="Staff Docs"
          subtitle="These docs will include everything you need to successfully staff our server. Don't share these docs with players."
        />

        <div ref={searchContainerRef} className="relative max-w-2xl mx-auto mt-2 mb-8">
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-[#27272a] bg-gray-50 dark:bg-[#131316] shadow-sm focus-within:ring-2 focus-within:ring-green-500 focus-within:border-green-500 transition-colors">
            <FontAwesomeIcon
              icon={searchState.loading ? faSpinner : faSearch}
              spin={searchState.loading}
              className="w-4 h-4 text-green-500 shrink-0"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search staff docs..."
              aria-label="Search staff docs"
              className="w-full bg-transparent text-sm sm:text-base text-gray-900 dark:text-[#fafafa] placeholder-gray-400 dark:placeholder-[#71717a] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                aria-label="Clear staff docs search"
                className="cursor-pointer p-1 text-gray-400 hover:text-gray-700 dark:hover:text-[#fafafa]"
              >
                <FontAwesomeIcon icon={faTimes} className="w-4 h-4" />
              </button>
            )}
          </div>

          {showSearchDropdown && (
            <div className="absolute left-0 right-0 mt-2 z-30 rounded-xl border border-gray-200 dark:border-[#27272a] bg-white dark:bg-[#131316] shadow-xl overflow-hidden max-h-96 overflow-y-auto">
              {searchState.loading && searchState.results.length === 0 ? (
                <p role="status" className="px-4 py-6 text-center text-sm text-gray-500 dark:text-[#a1a1aa]">
                  Searching staff docs…
                </p>
              ) : searchState.error ? (
                <p role="alert" className="px-4 py-4 text-center text-sm text-red-600 dark:text-red-400">
                  {searchState.error}
                </p>
              ) : searchState.results.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-gray-500 dark:text-[#a1a1aa]">
                  No staff docs matched &ldquo;{trimmedSearchQuery}&rdquo;.
                </p>
              ) : (
                <ul role="listbox" aria-label="Staff docs search results" className="p-2 space-y-1">
                  {searchState.results.map((item, idx) => {
                    const isActive = idx === searchActiveIndex;
                    return (
                      <li key={item.id} role="option" aria-selected={isActive}>
                        <button
                          type="button"
                          onMouseEnter={() => setSearchActiveIndex(idx)}
                          onClick={() => handleSelectSearchResult(item)}
                          className={`cursor-pointer w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                            isActive
                              ? 'bg-green-500/15 text-green-700 dark:text-green-400'
                              : 'text-gray-800 dark:text-[#fafafa] hover:bg-gray-100 dark:hover:bg-[#1a1a20]'
                          }`}
                        >
                          <div className="font-medium text-sm truncate">{item.title}</div>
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
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-3 rounded-xl border border-gray-200 dark:border-[#27272a] bg-gray-50 dark:bg-[#131316] p-4 shadow-sm">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#a1a1aa] px-2 mb-3">
              Documents
            </h2>

            {docsListState.loading ? (
              <p role="status" className="text-sm text-gray-600 dark:text-[#a1a1aa] px-2 py-2">
                Loading documents…
              </p>
            ) : docsListState.error ? (
              <div className="px-2 py-2 space-y-3">
                <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                  {docsListState.error}
                </p>
                <Button
                  variant="subtle"
                  onClick={() => setDocsReloadTick((tick) => tick + 1)}
                >
                  Retry
                </Button>
              </div>
            ) : docsListState.docs.length === 0 ? (
              <p className="text-sm text-gray-600 dark:text-[#a1a1aa] px-2 py-2">
                No staff documents found.
              </p>
            ) : (
              <nav aria-label="Staff documents" className="flex flex-col gap-1">
                {docsListState.docs.map((doc) => {
                  const isActive = doc.slug === activeSlug;
                  return (
                    <Link
                      key={doc.slug}
                      to={`/dashboard/staff-docs/${doc.slug}`}
                      aria-current={isActive ? 'page' : undefined}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-green-600 text-white'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-[#27272a]'
                      }`}
                    >
                      {doc.title}
                    </Link>
                  );
                })}
              </nav>
            )}
          </aside>

          <section className="lg:col-span-9 min-w-0">
            {activeDocState.loading ? (
              <div className="rounded-xl border border-gray-200 dark:border-[#27272a] bg-white dark:bg-[#131316] p-12 text-center shadow-sm">
                <p role="status" className="text-sm text-gray-600 dark:text-[#a1a1aa]">
                  Loading document…
                </p>
              </div>
            ) : activeDocState.error ? (
              <div className="rounded-xl border border-gray-200 dark:border-[#27272a] bg-white dark:bg-[#131316] p-10 text-center shadow-sm space-y-4">
                <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                  {activeDocState.error}
                </p>
                <Button
                  variant="primary"
                  onClick={() => setDocReloadTick((tick) => tick + 1)}
                >
                  Retry
                </Button>
              </div>
            ) : activeSlug ? (
              <DocViewer
                content={activeDocState.content}
                title={pageTitle}
                className="!px-0 !py-0"
              />
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
};

export default StaffDocsPage;
