import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

/**
 * CompatibilityBar component for RoomWe.
 * Renders an animated horizontal progress bar whose color reflects match quality:
 *   ≥ 85 → green
 *   ≥ 70 → primary purple
 *   ≥ 50 → orange
 *   <  50 → red
 */

const getColorClass = (pct) => {
  if (pct >= 85) return 'bg-green-500';
  if (pct >= 70) return 'bg-primary';
  if (pct >= 50) return 'bg-orange-400';
  return 'bg-red-400';
};

const getLabelColor = (pct) => {
  if (pct >= 85) return 'text-green-600';
  if (pct >= 70) return 'text-primary';
  if (pct >= 50) return 'text-orange-500';
  return 'text-red-500';
};

const CompatibilityBar = ({
  percentage = 0,     // 0 – 100
  showLabel = true,
  label = 'Match',
  className = '',
}) => {
  // Animate from 0 → percentage on mount
  const [width, setWidth] = useState(0);
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      // Small delay to allow CSS transition to play on first render
      const id = requestAnimationFrame(() => {
        setWidth(Math.min(100, Math.max(0, percentage)));
      });
      return () => cancelAnimationFrame(id);
    }
  }, [percentage]);

  const colorClass = getColorClass(percentage);
  const labelColor = getLabelColor(percentage);

  return (
    <div className={clsx('w-full', className)}>
      {/* Header row: label + percentage */}
      {showLabel && (
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-xs font-medium text-gray-500">{label}</span>
          <span className={clsx('text-xs font-bold', labelColor)}>
            {percentage}%
          </span>
        </div>
      )}

      {/* Track */}
      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
        {/* Animated fill */}
        <div
          className={clsx('h-full rounded-full transition-all duration-700 ease-out', colorClass)}
          style={{ width: `${width}%` }}
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${label}: ${percentage}%`}
        />
      </div>
    </div>
  );
};

export default CompatibilityBar;
