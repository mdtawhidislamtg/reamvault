'use client';

import React, { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface QuadPoint {
  x: number; // 0..100 percent
  y: number; // 0..100 percent
}

/** Interactive 4-corner perspective crop preview with keyboard-accessible corner handles. */
export function CameraQuadOverlay({
  points,
  onChange,
  invalid = false,
}: {
  points: [QuadPoint, QuadPoint, QuadPoint, QuadPoint];
  onChange: (next: [QuadPoint, QuadPoint, QuadPoint, QuadPoint]) => void;
  invalid?: boolean;
}) {
  const labels = ['Top-left corner', 'Top-right corner', 'Bottom-right corner', 'Bottom-left corner'];
  const polyPoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  const nudge = (idx: number, dx: number, dy: number) => {
    const next = [...points] as [QuadPoint, QuadPoint, QuadPoint, QuadPoint];
    next[idx] = {
      x: Math.min(100, Math.max(0, next[idx].x + dx)),
      y: Math.min(100, Math.max(0, next[idx].y + dy)),
    };
    onChange(next);
  };

  return (
    <div className="relative h-56 w-44 rounded-md bg-camera overflow-hidden border border-border select-none">
      <div className="absolute inset-4 rounded-sm bg-surface-elevated/90 shadow-card flex flex-col justify-center p-3 gap-1.5">
        <div className="h-2.5 w-3/4 rounded-pill bg-border" />
        <div className="h-2 w-full rounded-pill bg-border" />
        <div className="h-2 w-5/6 rounded-pill bg-border" />
        <div className="h-2 w-2/3 rounded-pill bg-border" />
      </div>

      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full pointer-events-none">
        <polygon
          points={polyPoints}
          fill="none"
          stroke={invalid ? 'var(--color-danger)' : 'var(--color-accent)'}
          strokeWidth="1.8"
          strokeDasharray={invalid ? '3 2' : undefined}
        />
      </svg>

      {points.map((pt, idx) => (
        <button
          key={labels[idx]}
          type="button"
          aria-label={`${labels[idx]} (${Math.round(pt.x)}%, ${Math.round(pt.y)}%)`}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 5 : 1;
            if (e.key === 'ArrowLeft') { e.preventDefault(); nudge(idx, -step, 0); }
            if (e.key === 'ArrowRight') { e.preventDefault(); nudge(idx, step, 0); }
            if (e.key === 'ArrowUp') { e.preventDefault(); nudge(idx, 0, -step); }
            if (e.key === 'ArrowDown') { e.preventDefault(); nudge(idx, 0, step); }
          }}
          style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
          className={cn(
            'absolute -translate-x-1/2 -translate-y-1/2 h-5 w-5 rounded-pill border-2 bg-on-accent shadow-card',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
            invalid ? 'border-danger' : 'border-accent',
          )}
        />
      ))}
    </div>
  );
}

export interface FilterOption {
  id: string;
  label: string;
}

/** Enhancement filter carousel with active slider disclosure. */
export function FilterCarousel({
  filters,
  selectedId,
  onSelect,
  onOpenAdjustments,
}: {
  filters: FilterOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  onOpenAdjustments?: () => void;
}) {
  return (
    <div role="radiogroup" aria-label="Enhancement filters" className="flex items-center gap-2.5 overflow-x-auto py-1">
      {filters.map((f) => {
        const isSelected = f.id === selectedId;
        return (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => (isSelected && onOpenAdjustments ? onOpenAdjustments() : onSelect(f.id))}
            className={cn(
              'relative flex flex-col items-center gap-1.5 rounded-md p-1.5 text-xs transition-all shrink-0',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
              isSelected ? 'bg-accent-soft text-accent-text font-semibold' : 'text-text-muted hover:bg-surface-hover',
            )}
          >
            <div
              className={cn(
                'flex h-16 w-14 items-center justify-center rounded-sm border bg-surface',
                isSelected ? 'border-2 border-accent' : 'border-border',
              )}
            >
              {isSelected ? (
                <SlidersHorizontal className="h-4 w-4 text-accent-text" aria-hidden="true" />
              ) : (
                <span className="h-6 w-4 rounded-sm bg-border" aria-hidden="true" />
              )}
            </div>
            <span className="max-w-[72px] truncate">{f.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Accessible labeled range slider for brightness/contrast/detail parameters. */
export function SliderControl({
  label,
  value,
  min = -50,
  max = 50,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
}) {
  return (
    <label className="flex items-center gap-3 text-xs">
      <span className="w-20 font-medium text-text">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 accent-accent cursor-pointer"
      />
      <span className="w-10 text-right font-mono text-text-muted">{value}</span>
    </label>
  );
}

/** Interactive placement transform box for e-signatures, stamps, and text boxes. */
export function InteractiveTransformBox({
  label,
  selected = true,
  onApplyAll,
  onDelete,
  children,
}: {
  label: string;
  selected?: boolean;
  onApplyAll?: () => void;
  onDelete?: () => void;
  children: React.ReactNode;
}) {
  const [scalePct, setScalePct] = useState(100);

  return (
    <div className="inline-flex flex-col items-start gap-2">
      <div
        tabIndex={0}
        aria-label={`${label} placement box (${scalePct}%)`}
        onKeyDown={(e) => {
          if (e.key === '+' || e.key === '=') setScalePct((s) => Math.min(160, s + 10));
          if (e.key === '-') setScalePct((s) => Math.max(60, s - 10));
          if ((e.key === 'Delete' || e.key === 'Backspace') && onDelete) onDelete();
        }}
        style={{ transform: `scale(${scalePct / 100})`, transformOrigin: 'top left' }}
        className={cn(
          'relative rounded-sm p-3 transition-transform',
          selected ? 'border-2 border-accent bg-accent-soft/20' : 'border border-transparent',
        )}
      >
        {children}
        {selected && (
          <>
            <span className="absolute -top-1.5 -left-1.5 h-3 w-3 rounded-pill border-2 border-accent bg-on-accent" aria-hidden="true" />
            <span className="absolute -top-1.5 -right-1.5 h-3 w-3 rounded-pill border-2 border-accent bg-on-accent" aria-hidden="true" />
            <span className="absolute -bottom-1.5 -left-1.5 h-3 w-3 rounded-pill border-2 border-accent bg-on-accent" aria-hidden="true" />
            <span className="absolute -bottom-1.5 -right-1.5 h-3 w-3 rounded-pill border-2 border-accent bg-on-accent" aria-hidden="true" />
          </>
        )}
      </div>
      {selected && (onApplyAll || onDelete) && (
        <div className="flex items-center gap-2 rounded-md border border-border bg-surface-elevated px-2.5 py-1 shadow-card text-xs">
          {onApplyAll && (
            <button type="button" onClick={onApplyAll} className="font-medium text-accent-text hover:underline">
              Apply to All Pages
            </button>
          )}
          {onDelete && (
            <button type="button" onClick={onDelete} className="font-medium text-danger hover:underline">
              Remove
            </button>
          )}
        </div>
      )}
    </div>
  );
}
