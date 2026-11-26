'use client';

import React, { useRef } from 'react';
import { cn } from '@/lib/cn';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SegmentedToggleProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'underline' | 'pill';
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

/** Accessible tab-style segmented toggle (e.g. Image | Text or Image | Word) with arrow-key support. */
export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
  variant = 'underline',
  ariaLabel = 'View mode',
  disabled = false,
  className,
}: SegmentedToggleProps<T>) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    for (let step = 1; step <= options.length; step++) {
      const nextIdx = (index + dir * step + options.length) % options.length;
      const candidate = options[nextIdx];
      if (!candidate.disabled && !disabled) {
        onChange(candidate.value);
        tabRefs.current[nextIdx]?.focus();
        break;
      }
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center',
        variant === 'underline'
          ? 'w-full border-b border-border bg-bg'
          : 'rounded-pill bg-surface p-1 border border-border',
        className,
      )}
    >
      {options.map((opt, idx) => {
        const isSelected = opt.value === value;
        const isDisabled = disabled || Boolean(opt.disabled);
        return (
          <button
            key={opt.value}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isSelected}
            tabIndex={isSelected ? 0 : -1}
            disabled={isDisabled}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className={cn(
              'relative inline-flex items-center justify-center text-sm font-medium transition-all duration-fast',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
              'disabled:opacity-50 disabled:pointer-events-none',
              variant === 'underline'
                ? cn(
                    'flex-1 h-10 px-4',
                    isSelected
                      ? 'text-accent-text font-semibold after:absolute after:inset-x-4 after:bottom-0 after:h-0.5 after:bg-accent'
                      : 'text-text-muted hover:text-text',
                  )
                : cn(
                    'h-8 px-4 rounded-pill',
                    isSelected ? 'bg-surface-elevated text-text shadow-card font-semibold' : 'text-text-muted hover:text-text',
                  ),
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
