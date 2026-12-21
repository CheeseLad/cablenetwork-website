import React, { useEffect, useState } from 'react';
import PageHeader from './PageHeader';
import Button from './Button';
import { useOptionalAuth } from '../context/AuthContext';
import {
  fetchStaffDocsAccess,
  getSteamLoginUrl,
  logoutSteamSession,
} from '../utils/steamAuth';

const StaffDocsPage = () => {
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

  const handleRetry = () => {
    setAccessState((prev) => ({ ...prev, loading: true, error: null }));
    setReloadTick((tick) => tick + 1);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    setSignOutError(null);
    try {
      if (auth) {
        await auth.logout();
      } else {
        await logoutSteamSession();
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

  return (
    <div className="bg-white dark:bg-[#09090b] py-8 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4">
        <PageHeader
          title="Staff Docs"
          subtitle="These docs will include everything you need to successfully staff our server. Don't share these docs with players."
        />
      </div>
    </div>
  );
};

export default StaffDocsPage;
