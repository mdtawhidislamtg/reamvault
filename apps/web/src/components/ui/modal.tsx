'use client';

import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { IconButton } from './button';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  variant?: 'center' | 'bottom-sheet';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/** Accessible Modal and BottomSheet with Escape close and focus restoration. */
export function Modal({
  open,
  onClose,
  title,
  description,
  variant = 'center',
  children,
  footer,
}: ModalProps) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prevFocus?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const isSheet = variant === 'bottom-sheet';

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex bg-camera/60 p-4',
        isSheet ? 'items-end justify-center p-0 sm:p-4' : 'items-center justify-center',
      )}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          'w-full bg-surface-elevated border border-border shadow-pop outline-none flex flex-col',
          isSheet
            ? 'max-w-lg max-h-[85vh] rounded-t-lg sm:rounded-lg p-5'
            : 'max-w-[440px] rounded-lg p-6',
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-lg font-semibold text-text">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-sm text-text-muted">
                {description}
              </p>
            )}
          </div>
          <IconButton label="Close dialog" variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        </div>

        <div className="mt-4 overflow-y-auto">{children}</div>

        {footer && (
          <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
