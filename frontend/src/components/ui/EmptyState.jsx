import React from 'react';
import clsx from 'clsx';
import Button from './Button';

/**
 * EmptyState component for RoomWe.
 * Centered layout with a large icon in a purple gradient circle, a heading,
 * descriptive sub-text, and an optional call-to-action button.
 *
 * Props:
 *  - icon        Lucide icon component (e.g. SearchX)
 *  - title       Bold heading string
 *  - description Supportive sub-text string
 *  - action      Optional { label: string, onClick: fn }
 *  - className   Additional wrapper classes
 */
const EmptyState = ({
  icon: Icon,
  title = 'Nothing here yet',
  description = '',
  action,
  className = '',
}) => {
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center text-center gap-4 py-16 px-6',
        className,
      )}
      aria-live="polite"
    >
      {/* Icon circle */}
      {Icon && (
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{
            background: 'linear-gradient(135deg, #EDE8FF 0%, #D6CBFF 100%)',
          }}
        >
          <Icon size={36} className="text-primary" strokeWidth={1.5} />
        </div>
      )}

      {/* Heading */}
      <div className="space-y-1.5 max-w-xs">
        <h3 className="text-base font-bold text-navy">{title}</h3>
        {description && (
          <p className="text-sm text-gray-400 leading-relaxed">{description}</p>
        )}
      </div>

      {/* Optional CTA */}
      {action && (
        <Button variant="primary" size="md" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;
