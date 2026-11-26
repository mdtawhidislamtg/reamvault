'use client';

import React, { useState } from 'react';
import { Plus, Tag as TagIcon, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface TagChipProps {
  label: string;
  variant?: 'display' | 'filter' | 'removable';
  selected?: boolean;
  disabled?: boolean;
  onToggle?: () => void;
  onRemove?: () => void;
  size?: 'sm' | 'md';
}

/** Pill tag chip supporting static display, toggleable filter, and removable modes. */
export function TagChip({
  label,
  variant = 'display',
  selected = false,
  disabled = false,
  onToggle,
  onRemove,
  size = 'sm',
}: TagChipProps) {
  const sizeCls = size === 'sm' ? 'h-6 px-2.5 text-xs' : 'h-8 px-3 text-xs';
  const baseCls = cn(
    'inline-flex items-center gap-1.5 rounded-pill border font-medium transition-colors duration-fast',
    sizeCls,
    selected
      ? 'bg-accent-soft border-accent text-accent-text'
      : 'bg-surface border-border text-text-muted',
    disabled && 'opacity-50 pointer-events-none',
  );

  if (variant === 'filter') {
    return (
      <button
        type="button"
        aria-pressed={selected}
        disabled={disabled}
        onClick={onToggle}
        className={cn(baseCls, 'hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring')}
      >
        <TagIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <span className={baseCls}>
      <TagIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
      {variant === 'removable' && onRemove && (
        <button
          type="button"
          disabled={disabled}
          onClick={onRemove}
          aria-label={`Remove tag ${label}`}
          className="rounded-pill p-0.5 hover:bg-surface-hover text-text-muted hover:text-text"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

export interface TagPickerProps {
  availableTags: string[];
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
  onCreateTag?: (tag: string) => void;
}

/** Interactive tag picker with inline creation and explicit empty state. */
export function TagPicker({ availableTags, selectedTags, onToggleTag, onCreateTag }: TagPickerProps) {
  const [draft, setDraft] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || !onCreateTag) return;
    onCreateTag(cleaned);
    setDraft('');
  };

  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-bg p-3">
      {availableTags.length === 0 ? (
        <p className="text-xs text-text-muted">No tags yet — create your first label below.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {availableTags.map((tag) => (
            <TagChip
              key={tag}
              label={tag}
              variant="filter"
              selected={selectedTags.includes(tag)}
              onToggle={() => onToggleTag(tag)}
            />
          ))}
        </div>
      )}
      {onCreateTag && (
        <form onSubmit={handleAdd} className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="New tag name..."
            aria-label="New tag name"
            className="h-8 flex-1 rounded-md border border-border-input bg-bg px-2.5 text-xs text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-focus-ring"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-surface px-2.5 text-xs font-medium text-text border border-border-input hover:bg-surface-hover disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </form>
      )}
    </div>
  );
}
