import React from 'react';
import clsx from 'clsx';

/**
 * Reusable Button component for RoomWe.
 * Supports multiple visual variants, sizes, loading states, and icon slots.
 */
const Button = ({
  children,
  variant = 'primary',  // primary | secondary | ghost | danger | outline
  size = 'md',          // sm | md | lg
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  className = '',
  ...props
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-200 ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ' +
    'disabled:opacity-50 disabled:cursor-not-allowed select-none';

  const variants = {
    primary:   'bg-primary text-white hover:bg-purple-700 active:bg-purple-800 shadow-sm hover:shadow-md',
    secondary: 'bg-secondary text-primary hover:bg-purple-100 border border-primary/10',
    ghost:     'text-primary hover:bg-secondary',
    danger:    'bg-red-500 text-white hover:bg-red-600 active:bg-red-700',
    outline:   'border-2 border-primary text-primary hover:bg-secondary',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5 h-8',
    md: 'text-sm px-5 py-2.5 h-10',
    lg: 'text-base px-7 py-3.5 h-12',
  };

  return (
    <button
      className={clsx(base, variants[variant], sizes[size], fullWidth && 'w-full', className)}
      disabled={disabled || loading}
      {...props}
    >
      {/* Spinner replaces leftIcon during loading */}
      {loading ? (
        <svg className="animate-spin h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}

      {children}

      {/* Right icon only shown when not loading */}
      {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
};

export default Button;
