import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from './PageHeader';
import Button from './Button';
import DocViewer from './DocViewer';
import { useOptionalAuth } from '../context/AuthContext';
import {
  fetchStaffDocsAccess,
  getSteamLoginUrl,
  logoutSteamSession,
} from '../utils/steamAuth';
import { fetchStaffDocsList, fetchStaffDoc } from '../utils/staffDocs';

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
    loadedTick: -1,
    docs: [],
    error: null,
  });
  const [docsReloadTick, setDocsReloadTick] = useState(0);

  const [activeDocState, setActiveDocState] = useState({
    requestKey: null,
    slug: null,
    title: null,
    content: '',
    error: null,
  });
  const [docReloadTick, setDocReloadTick] = useState(0);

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

    fetchStaffDocsList({ signal: controller.signal })
      .then((docs) => {
        setDocsListState({
          loadedTick: docsReloadTick,
          docs,
          error: null,
        });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setDocsListState({
          loadedTick: docsReloadTick,
          docs: [],
          error: err.message || 'Unable to load staff docs list.',
        });
      });

    return () => controller.abort();
  }, [accessState.authorized, docsReloadTick]);

  const activeSlug = routeSlug || docsListState.docs[0]?.slug || null;
  const activeDocRequestKey = activeSlug ? `${activeSlug}:${docReloadTick}` : null;
  const isDocsListLoading =
    accessState.authorized && docsListState.loadedTick !== docsReloadTick;
  const isActiveDocLoading =
    accessState.authorized &&
    Boolean(activeDocRequestKey) &&
    activeDocState.requestKey !== activeDocRequestKey;

  useEffect(() => {
    if (!accessState.authorized || !activeSlug || !activeDocRequestKey) return;

    const controller = new AbortController();

    fetchStaffDoc(activeSlug, { signal: controller.signal })
      .then((doc) => {
        setActiveDocState({
          requestKey: activeDocRequestKey,
          slug: doc.slug,
          title: doc.title,
          content: doc.content,
          error: null,
        });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setActiveDocState({
          requestKey: activeDocRequestKey,
          slug: activeSlug,
          title: null,
          content: '',
          error: err.message || 'Unable to load staff document.',
        });
      });

    return () => controller.abort();
  }, [accessState.authorized, activeSlug, activeDocRequestKey]);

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

  return (
    <div className="bg-white dark:bg-[#09090b] py-8 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4">
        <PageHeader
          title="Staff Docs"
          subtitle="These docs will include everything you need to successfully staff our server. Don't share these docs with players."
        />

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-3 rounded-xl border border-gray-200 dark:border-[#27272a] bg-gray-50 dark:bg-[#131316] p-4 shadow-sm">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#a1a1aa] px-2 mb-3">
              Documents
            </h2>

            {isDocsListLoading ? (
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
            {isActiveDocLoading ? (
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
