import React, { useEffect } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getSteamLoginUrl, sanitizeReturnTo } from '../utils/steamAuth';

const DEFAULT_RETURN_TO = '/dashboard/overview';

const defaultRedirect = (url) => {
  window.location.replace(url);
};

const LoginRedirect = ({ redirect = defaultRedirect }) => {
  const [searchParams] = useSearchParams();
  const { loading, authenticated } = useAuth();

  const rawReturnTo = searchParams.get('returnTo');
  const returnTo = rawReturnTo ? sanitizeReturnTo(rawReturnTo) : DEFAULT_RETURN_TO;

  useEffect(() => {
    if (!loading && !authenticated) {
      redirect(getSteamLoginUrl(returnTo));
    }
  }, [loading, authenticated, returnTo, redirect]);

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

  if (authenticated) {
    return <Navigate to={returnTo} replace />;
  }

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
};

export default LoginRedirect;
