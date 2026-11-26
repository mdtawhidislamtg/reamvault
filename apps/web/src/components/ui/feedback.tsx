'use client';

import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './button';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

const BADGE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-surface text-text-muted border-border',
  accent: 'bg-accent-soft text-accent-text border-accent/25',
  success: 'bg-success-soft text-success border-success/25',
  warning: 'bg-warning-soft text-warning border-warning/25',
  danger: 'bg-danger-soft text-danger border-danger/25',
};

/** Pill status badge pairing color with readable text. */
export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill border px-2.5 py-0.5 text-xs font-medium',
        BADGE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export interface ToastProps {
  variant?: 'info' | 'success' | 'warning' | 'error' | 'progress';
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
}

/** Accessible status toast / banner using polite or assertive live regions. */
export function Toast({ variant = 'info', message, actionLabel, onAction, onDismiss }: ToastProps) {
  const isAlert = variant === 'error' || variant === 'warning';

  const variantCls: Record<NonNullable<ToastProps['variant']>, string> = {
    info: 'bg-surface-dark text-text-on-dark border-surface-dark',
    progress: 'bg-surface-dark text-text-on-dark border-surface-dark',
    success: 'bg-success-soft text-success border-success',
    warning: 'bg-warning-soft text-warning border-warning',
    error: 'bg-danger-soft text-danger border-danger',
  };

  const icon =
    variant === 'progress' ? (
      <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
    ) : variant === 'success' ? (
      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
    ) : variant === 'warning' ? (
      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
    ) : variant === 'error' ? (
      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
    ) : (
      <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
    );

  return (
    <div
      role={isAlert ? 'alert' : 'status'}
      aria-live={isAlert ? 'assertive' : 'polite'}
      className={cn(
        'flex items-center gap-3 rounded-md border px-3.5 py-2.5 text-sm font-medium shadow-pop min-w-[280px] max-w-[440px]',
        variantCls[variant],
      )}
    >
      {icon}
      <span className="flex-1">{message}</span>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="text-xs font-semibold underline underline-offset-2 shrink-0"
        >
          {actionLabel}
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded-sm p-1 opacity-80 hover:opacity-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Consistent empty-state card with heading, guidance, and optional primary CTA. */
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-surface p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-pill bg-accent-soft text-accent-text">
        {icon}
      </div>
      <h2 className="mt-3 text-base font-semibold text-text">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-text-muted">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-4">
          <Button size="md" variant="primary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
