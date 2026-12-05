import React from 'react';
import clsx from 'clsx';
import { Star } from 'lucide-react';

/**
 * StarRating component for RoomWe.
 * Renders filled / half / empty stars based on a numeric rating.
 * Non-interactive by default. Optionally shows a review count next to the stars.
 */
const StarRating = ({
  rating = 0,      // Numeric rating, e.g. 4.3
  maxStars = 5,
  showCount = false,
  count,           // Optional review count to display alongside stars
  size = 14,       // Icon px size
  className = '',
}) => {
  // Build an array of star fill states: 'full' | 'half' | 'empty'
  const stars = Array.from({ length: maxStars }, (_, i) => {
    const threshold = i + 1;
    if (rating >= threshold) return 'full';
    if (rating >= threshold - 0.5) return 'half';
    return 'empty';
  });

  return (
    <div className={clsx('inline-flex items-center gap-0.5', className)} aria-label={`Rating: ${rating} out of ${maxStars}`}>
      {stars.map((fill, idx) => (
        <span key={idx} className="relative inline-flex items-center" style={{ width: size, height: size }}>
          {/* Empty star base */}
          <Star
            size={size}
            className="text-gray-200 fill-gray-200"
            strokeWidth={0}
            aria-hidden="true"
          />

          {/* Filled overlay — clipped to 100% (full) or 50% (half) */}
          {fill !== 'empty' && (
            <Star
              size={size}
              className="absolute inset-0 text-yellow-400 fill-yellow-400"
              strokeWidth={0}
              aria-hidden="true"
              style={{
                clipPath: fill === 'half' ? 'inset(0 50% 0 0)' : undefined,
              }}
            />
          )}
        </span>
      ))}

      {/* Numeric rating label */}
      <span className="ml-1 text-xs font-semibold text-navy">{rating.toFixed(1)}</span>

      {/* Optional review count */}
      {showCount && count !== undefined && (
        <span className="text-xs text-gray-400 ml-0.5">({count})</span>
      )}
    </div>
  );
};

export default StarRating;
