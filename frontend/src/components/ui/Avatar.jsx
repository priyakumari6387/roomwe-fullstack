import React from 'react';
import clsx from 'clsx';

/**
 * Avatar component for RoomWe.
 * Shows a profile image when `src` is provided; otherwise renders a purple gradient
 * circle with the user's initials. An optional online indicator dot can be toggled.
 */

// Pixel sizes for each named size token
const SIZE_MAP = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 80,
};

// Tailwind class maps so PurgeCSS keeps them
const SIZE_CLASSES = {
  xs: 'w-6 h-6 text-[9px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
};

// Online dot size relative to avatar size
const DOT_CLASSES = {
  xs: 'w-1.5 h-1.5 border',
  sm: 'w-2 h-2 border',
  md: 'w-2.5 h-2.5 border-2',
  lg: 'w-3 h-3 border-2',
  xl: 'w-4 h-4 border-2',
};

/**
 * Extracts up to 2 initials from a display name.
 * e.g. "Aditi Sharma" → "AS", "Rohan" → "R"
 */
const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

const Avatar = ({
  src,
  name = '',
  size = 'md',     // xs | sm | md | lg | xl
  online = false,  // Show green online dot
  className = '',
  ...props
}) => {
  const initials = getInitials(name);

  return (
    <div className={clsx('relative inline-flex shrink-0', className)} {...props}>
      {src ? (
        /* Photo avatar */
        <img
          src={src}
          alt={name || 'avatar'}
          width={SIZE_MAP[size]}
          height={SIZE_MAP[size]}
          className={clsx(
            'rounded-full object-cover',
            SIZE_CLASSES[size],
          )}
          onError={(e) => {
            // If image fails to load, hide it so the fallback div below shows
            e.currentTarget.style.display = 'none';
          }}
        />
      ) : (
        /* Initials fallback */
        <span
          className={clsx(
            'rounded-full flex items-center justify-center font-semibold text-white select-none',
            SIZE_CLASSES[size],
          )}
          style={{
            background: 'linear-gradient(135deg, #5135D9 0%, #A78BFA 100%)',
          }}
          aria-label={name}
        >
          {initials || '?'}
        </span>
      )}

      {/* Online status indicator */}
      {online && (
        <span
          className={clsx(
            'absolute bottom-0 right-0 rounded-full bg-green-500 border-white',
            DOT_CLASSES[size],
          )}
          aria-label="Online"
        />
      )}
    </div>
  );
};

export default Avatar;
