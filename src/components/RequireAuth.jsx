import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getSteamLoginUrl } from '../utils/steamAuth';
import Button from './Button';

const defaultRedirect = (url) => {
  window.location.replace(url);
};

const RequireAuth = ({ children, redirect = defaultRedirect }) => {
  const location = useLocation();
  const { loading, authenticated, error, refresh } = useAuth();

  useEffect(() => {
    if (!loading && !error && !authenticated) {
      const returnTo = `${location.pathname}${location.search}`;
      redirect(getSteamLoginUrl(returnTo));
    }
  }, [loading, error, authenticated, location.pathname, location.search, redirect]);

  if (loading) {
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

  if (error) {
    return (
      <div className="bg-white dark:bg-[#09090b] min-h-[50vh] flex items-center justify-center px-4 py-24 transition-colors duration-200">
        <div
          role="alert"
          className="max-w-md w-full rounded-xl border border-gray-200 dark:border-[#27272a] bg-gray-50 dark:bg-[#131316] p-8 text-center shadow-sm space-y-4"
        >
          <h1 className="text-xl font-bold text-gray-900 dark:text-[#fafafa]">
            Unable to Verify Session
          </h1>
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button variant="primary" onClick={refresh}>
              Retry
            </Button>
            <Button to="/" variant="subtle">
              Return Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="bg-white dark:bg-[#09090b] min-h-[50vh] flex items-center justify-center px-4 py-24 transition-colors duration-200">
        <p
          role="status"
          className="text-center text-sm text-gray-600 dark:text-[#a1a1aa]"
        >
          Redirecting to Steam…
        </p>
      </div>
    );
  }

  return children || <Outlet />;
};

export default RequireAuth;
