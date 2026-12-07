import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSun, faMoon } from '@fortawesome/free-solid-svg-icons';

const ThemeToggle = ({ className = '' }) => {
  const { effectiveTheme, toggleTheme } = useTheme();
  const isDark = effectiveTheme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`cursor-pointer p-2 rounded-lg text-gray-500 hover:text-green-500 dark:text-[#a1a1aa] dark:hover:text-green-400 hover:bg-gray-100 dark:hover:bg-[#1a1a20] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 flex items-center justify-center ${className}`}
    >
      <FontAwesomeIcon icon={isDark ? faSun : faMoon} className="w-5 h-5" aria-hidden="true" />
    </button>
  );
};

export default ThemeToggle;
