import React from 'react';
import clsx from 'clsx';
import { lifestyleTagColors } from '../../data/tagColors';

/**
 * Badge component for lifestyle / interest tags.
 * Color is automatically derived from the lifestyleTagColors map in mockRoommates.
 * Falls back to a neutral purple style for unknown tags.
 */
const Badge = ({
  label,
  size = 'md',   // sm | md
  className = '',
}) => {
  // Resolve the Tailwind color classes for this tag, or fall back to a default
  const colorClasses = lifestyleTagColors[label] ?? 'bg-secondary text-primary';

  const sizes = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center font-medium rounded-full leading-none',
        colorClasses,
        sizes[size],
        className,
      )}
    >
      {label}
    </span>
  );
};

export default Badge;
