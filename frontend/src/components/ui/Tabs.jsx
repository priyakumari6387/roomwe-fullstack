import React from 'react';
import clsx from 'clsx';

/**
 * Tabs component for RoomWe.
 * Renders a horizontal pill-style tab bar.
 *
 * Props:
 *  - tabs      Array of { id: string, label: string, count?: number }
 *  - activeTab The currently active tab id
 *  - onChange  Callback: (id: string) => void
 *  - className Extra wrapper classes
 */
const Tabs = ({
  tabs = [],
  activeTab,
  onChange,
  className = '',
}) => {
  return (
    <div
      role="tablist"
      aria-label="Tab navigation"
      className={clsx(
        'flex gap-1 p-1 bg-gray-100 rounded-xl w-fit',
        className,
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;

        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            aria-controls={`tabpanel-${tab.id}`}
            id={`tab-${tab.id}`}
            onClick={() => onChange?.(tab.id)}
            className={clsx(
              // Base pill styles
              'inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium',
              'transition-all duration-200 focus-visible:outline-none focus-visible:ring-2',
              'focus-visible:ring-primary focus-visible:ring-offset-1 select-none whitespace-nowrap',
              // Active vs inactive
              isActive
                ? 'bg-primary text-white shadow-sm'
                : 'text-gray-500 hover:text-primary hover:bg-white/70',
            )}
          >
            {tab.label}

            {/* Optional count badge */}
            {tab.count !== undefined && (
              <span
                className={clsx(
                  'inline-flex items-center justify-center rounded-full text-[10px] font-bold',
                  'min-w-[18px] h-[18px] px-1',
                  isActive
                    ? 'bg-white/25 text-white'
                    : 'bg-gray-200 text-gray-500',
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
