import React from 'react';
import { useSearchParams } from 'react-router-dom';

const AUTH_ERROR_MESSAGES = {
  cancelled: 'Steam sign-in was cancelled.',
  invalid_state: 'Your Steam sign-in session expired or was invalid. Please try again.',
  steam_auth_failed: 'Steam authentication failed. Please try again.',
};

const AuthErrorBanner = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const errorCode = searchParams.get('authError');

  if (!errorCode) return null;

  const message =
    AUTH_ERROR_MESSAGES[errorCode] || 'Unable to complete Steam sign-in. Please try again.';

  const handleDismiss = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('authError');
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div
      role="alert"
      className="bg-red-50 dark:bg-red-950/60 border-b border-red-200 dark:border-red-900/70 text-red-800 dark:text-red-200"
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4 text-sm">
        <span>{message}</span>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss authentication error"
          className="shrink-0 rounded px-2 py-1 text-xs font-medium text-red-700 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
};

export default AuthErrorBanner;
