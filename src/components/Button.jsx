import React from 'react';
import { Link } from 'react-router-dom';

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded font-medium transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

const VARIANT_CLASSES = {
  primary: 'bg-green-600 hover:bg-green-700 text-white',
  danger: 'bg-red-600 hover:bg-red-700 text-white',
  secondary:
    'bg-gray-500 hover:bg-gray-600 dark:bg-[#27272a] dark:hover:bg-[#3f3f46] text-white',
  subtle:
    'bg-gray-100 hover:bg-gray-200 dark:bg-[#1a1a20] dark:hover:bg-[#27272a] text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-[#27272a]',
  blue: 'bg-blue-500 hover:bg-blue-600 text-white',
  discord: 'bg-[#5865F2] hover:bg-[#4752C4] text-white',
};

const SIZE_CLASSES = {
  xs: 'py-1 px-2.5 text-xs',
  sm: 'py-1.5 px-3 text-sm',
  md: 'py-2 px-4',
  lg: 'py-2.5 px-5',
};

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  to,
  href,
  external = false,
  type = 'button',
  className = '',
  ...props
}) => {
  const classes = [
    BASE_CLASSES,
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    const externalProps = external
      ? { target: '_blank', rel: 'noopener noreferrer' }
      : {};
    return (
      <a href={href} className={classes} {...externalProps} {...props}>
        {children}
      </a>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
};

export default Button;
