import React, { useEffect, useRef, useCallback } from 'react';
import clsx from 'clsx';
import { X } from 'lucide-react';

/**
 * Modal component for RoomWe.
 * Features:
 *  - Dark backdrop overlay (click-outside to close)
 *  - Centered white card with rounded-2xl
 *  - Close button (X icon)
 *  - Focus trap: Tab key stays within modal when open
 *  - Escape key closes modal
 *  - Three width sizes: sm | md | lg
 *
 * Props:
 *  - isOpen    boolean — controls visibility
 *  - onClose   () => void — called when overlay/X/Escape pressed
 *  - title     Optional string heading
 *  - children  Modal body content
 *  - size      'sm' | 'md' | 'lg'  (default 'md')
 *  - className Extra classes on the card
 */

const SIZE_CLASSES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-2xl',
};

// Selectors for focusable elements used in focus-trap logic
const FOCUSABLE_SELECTORS = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const Modal = ({
  isOpen = false,
  onClose,
  title,
  children,
  size = 'md',
  className = '',
}) => {
  const overlayRef = useRef(null);
  const cardRef    = useRef(null);

  /* ── Escape key handler ─────────────────────────────────────────────────── */
  useEffect(() => {
    if (!isOpen) return;

    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  /* ── Focus trap ─────────────────────────────────────────────────────────── */
  const handleTabKey = useCallback(
    (e) => {
      if (e.key !== 'Tab' || !cardRef.current) return;

      const focusable = Array.from(
        cardRef.current.querySelectorAll(FOCUSABLE_SELECTORS),
      ).filter((el) => !el.closest('[aria-hidden="true"]'));

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last  = focusable[focusable.length - 1];

      if (e.shiftKey) {
        // Shift+Tab — wrap from first to last
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        // Tab — wrap from last to first
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (!isOpen) return;
    document.addEventListener('keydown', handleTabKey);

    // Auto-focus first focusable element when modal opens
    const id = setTimeout(() => {
      const first = cardRef.current?.querySelector(FOCUSABLE_SELECTORS);
      first?.focus();
    }, 50);

    return () => {
      document.removeEventListener('keydown', handleTabKey);
      clearTimeout(id);
    };
  }, [isOpen, handleTabKey]);

  /* ── Body scroll lock ───────────────────────────────────────────────────── */
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  /* ── Click-outside handler ──────────────────────────────────────────────── */
  const handleOverlayClick = (e) => {
    if (e.target === overlayRef.current) onClose?.();
  };

  if (!isOpen) return null;

  return (
    /* Backdrop */
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/50 backdrop-blur-sm animate-fade-in"
      onClick={handleOverlayClick}
      aria-modal="true"
      role="dialog"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      {/* Card */}
      <div
        ref={cardRef}
        className={clsx(
          'relative w-full bg-white rounded-2xl shadow-2xl animate-slide-up',
          'flex flex-col max-h-[90vh]',
          SIZE_CLASSES[size],
          className,
        )}
      >
        {/* Header — only rendered when title is provided */}
        {title && (
          <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100 shrink-0">
            <h2 id="modal-title" className="text-base font-bold text-navy">
              {title}
            </h2>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-navy hover:bg-gray-100 transition-colors"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Close button when no title */}
        {!title && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-navy hover:bg-gray-100 transition-colors z-10"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        )}

        {/* Scrollable body */}
        <div className="overflow-y-auto px-6 py-5 flex-1">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;
