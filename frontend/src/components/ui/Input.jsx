import React, { useState } from 'react';
import clsx from 'clsx';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Reusable Input component for RoomWe.
 * Supports labels, error/helper text, icon slots, and built-in password visibility toggle.
 */
const Input = ({
  id,
  label,
  type = 'text',
  placeholder = '',
  value,
  onChange,
  error,
  helperText,
  required = false,
  leftIcon,
  rightIcon,          // Used for custom right icon; overridden by password toggle when type='password'
  className = '',
  disabled = false,
  ...props
}) => {
  // Internal state for toggling password visibility
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === 'password';
  // When type=password, derive the actual input type from toggle state
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  const hasLeftIcon  = Boolean(leftIcon);
  const hasRightIcon = Boolean(isPassword || rightIcon);

  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      {/* Label */}
      {label && (
        <label
          htmlFor={id}
          className="text-sm font-medium text-navy"
        >
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}

      {/* Input wrapper — positions icons absolutely */}
      <div className="relative">
        {/* Left icon */}
        {hasLeftIcon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
            {leftIcon}
          </span>
        )}

        <input
          id={id}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          className={clsx(
            // Base styles
            'w-full rounded-xl border bg-white text-sm text-navy placeholder:text-gray-400',
            'transition-all duration-200',
            'focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary',
            'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-50',
            // Padding adjustments for icons
            hasLeftIcon  ? 'pl-10' : 'pl-4',
            hasRightIcon ? 'pr-10' : 'pr-4',
            'py-2.5 h-11',
            // Error vs normal border
            error
              ? 'border-red-400 focus:ring-red-300 focus:border-red-500'
              : 'border-gray-200 hover:border-primary/40',
          )}
          {...props}
        />

        {/* Right icon — password toggle takes priority */}
        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary transition-colors"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        ) : (
          rightIcon && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
              {rightIcon}
            </span>
          )
        )}
      </div>

      {/* Error message */}
      {error && (
        <p className="text-xs text-red-500 flex items-center gap-1">
          <span className="inline-block w-1 h-1 rounded-full bg-red-500 shrink-0" />
          {error}
        </p>
      )}

      {/* Helper text — only shown when there's no error */}
      {helperText && !error && (
        <p className="text-xs text-gray-400">{helperText}</p>
      )}
    </div>
  );
};

export default Input;
