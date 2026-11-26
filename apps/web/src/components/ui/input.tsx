'use client';

import React, { useId, useState } from 'react';
import { Eye, EyeOff, Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  helperText?: string;
  error?: string;
  size?: 'sm' | 'md' | 'lg';
  leadingIcon?: React.ReactNode;
  trailingSlot?: React.ReactNode;
}

const INPUT_SIZE_CLASSES: Record<NonNullable<InputProps['size']>, string> = {
  sm: 'h-9 text-sm px-3',
  md: 'h-10 text-sm px-3.5',
  lg: 'h-12 text-base px-4',
};

/** Token-driven text input with label, helper text, and WCAG-compliant error wiring. */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, helperText, error, size = 'md', leadingIcon, trailingSlot, id, className, disabled, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const messageId = `${inputId}-message`;
    const hasError = Boolean(error);

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-text">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leadingIcon && (
            <span className="pointer-events-none absolute left-3 text-text-muted" aria-hidden="true">
              {leadingIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={hasError || undefined}
            aria-describedby={error || helperText ? messageId : undefined}
            className={cn(
              'w-full rounded-md border bg-bg text-text placeholder:text-text-muted transition-colors duration-fast',
              'focus:outline-none focus:ring-2 focus:ring-focus-ring focus:border-accent',
              'disabled:bg-surface disabled:opacity-60 disabled:cursor-not-allowed',
              hasError ? 'border-danger focus:ring-danger' : 'border-border-input',
              INPUT_SIZE_CLASSES[size],
              leadingIcon ? 'pl-10' : '',
              trailingSlot ? 'pr-10' : '',
              className,
            )}
            {...props}
          />
          {trailingSlot && (
            <div className="absolute right-2 flex items-center">{trailingSlot}</div>
          )}
        </div>
        {(error || helperText) && (
          <p
            id={messageId}
            className={cn('text-xs', hasError ? 'text-danger font-medium' : 'text-text-muted')}
          >
            {error ?? helperText}
          </p>
        )}
      </div>
    );
  },
);
Input.displayName = 'Input';

export interface SearchInputProps extends Omit<InputProps, 'leadingIcon' | 'trailingSlot' | 'type'> {
  onClear?: () => void;
}

/** Search field with built-in leading icon and accessible clear trigger. */
export function SearchInput({ value, onClear, ...props }: SearchInputProps) {
  const hasValue = typeof value === 'string' && value.length > 0;
  return (
    <Input
      type="search"
      value={value}
      leadingIcon={<Search className="h-4 w-4" />}
      trailingSlot={
        hasValue && onClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="rounded-sm p-1 text-text-muted hover:text-text hover:bg-surface-hover"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : undefined
      }
      {...props}
    />
  );
}

/** Password input with accessible show/hide visibility toggle. */
export function PasswordField(props: Omit<InputProps, 'type' | 'trailingSlot'>) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      type={visible ? 'text' : 'password'}
      trailingSlot={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="rounded-sm p-1 text-text-muted hover:text-text hover:bg-surface-hover"
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
      }
      {...props}
    />
  );
}
