'use client';

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Lock,
  MoreVertical,
  RefreshCw,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { TagChip } from './tag-chip';

export interface DocumentCardProps {
  title: string;
  updatedAt: string;
  pageCount: number;
  sizeLabel: string;
  variant?: 'grid' | 'list' | 'shared' | 'trash';
  syncStatus?: 'synced' | 'syncing' | 'error' | 'local_only';
  isLocked?: boolean;
  selected?: boolean;
  selectable?: boolean;
  tags?: string[];
  sharedRole?: 'viewer' | 'commenter' | 'editor';
  onOpen?: () => void;
  onToggleSelect?: () => void;
  onMore?: () => void;
  onRestore?: () => void;
  onPurge?: () => void;
}

/** Document library card/row supporting selection, sync states, shared roles, and trash actions. */
export function DocumentCard({
  title,
  updatedAt,
  pageCount,
  sizeLabel,
  variant = 'list',
  syncStatus = 'synced',
  isLocked = false,
  selected = false,
  selectable = false,
  tags = [],
  sharedRole,
  onOpen,
  onToggleSelect,
  onMore,
  onRestore,
  onPurge,
}: DocumentCardProps) {
  const isGrid = variant === 'grid';

  return (
    <article
      className={cn(
        'group relative min-w-0 w-full max-w-full rounded-md border bg-surface-elevated shadow-card transition-all duration-fast',
        selected ? 'border-2 border-accent bg-accent-soft/40' : 'border-border hover:border-border-input',
        isGrid ? 'flex flex-col p-3 gap-2.5 min-w-[140px]' : 'flex items-center gap-3 p-3 min-h-[72px]',
      )}
    >
      {selectable && (
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelect}
          aria-label={`Select document ${title}`}
          className="h-4 w-4 rounded-sm border-border-input text-accent focus:ring-focus-ring shrink-0"
        />
      )}

      <div
        className={cn(
          'flex items-center justify-center rounded-sm bg-surface border border-border text-text-muted shrink-0 relative',
          isGrid ? 'h-32 w-full' : 'h-12 w-10',
        )}
      >
        <FileText className="h-5 w-5" aria-hidden="true" />
        {isLocked && (
          <span
            title="Password protected"
            className="absolute bottom-1 right-1 rounded-pill bg-surface-dark p-1 text-text-on-dark"
          >
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span className="sr-only">Password protected</span>
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpen}
          className="block w-full text-left text-sm font-semibold text-text truncate hover:text-accent-text focus-visible:outline-none focus-visible:underline"
        >
          {title}
        </button>

        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-text-muted">
          <span>{pageCount} {pageCount === 1 ? 'page' : 'pages'}</span>
          <span aria-hidden="true">·</span>
          <span>{sizeLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{updatedAt}</span>
        </div>

        {(tags.length > 0 || sharedRole) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {sharedRole && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-text">
                <Users className="h-3 w-3" aria-hidden="true" />
                {sharedRole}
              </span>
            )}
            {tags.map((t) => (
              <TagChip key={t} label={t} />
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {syncStatus === 'syncing' && (
          <span className="inline-flex items-center gap-1 text-xs text-accent-text" role="status">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span className="sr-only">Syncing</span>
          </span>
        )}
        {syncStatus === 'synced' && (
          <span className="text-success" title="Synced">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">Synced</span>
          </span>
        )}
        {syncStatus === 'error' && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-warning">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </span>
        )}

        {variant === 'trash' ? (
          <div className="flex items-center gap-1">
            {onRestore && (
              <button
                type="button"
                onClick={onRestore}
                aria-label={`Restore ${title}`}
                className="rounded-md p-1.5 text-text-muted hover:bg-surface-hover hover:text-text"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            {onPurge && (
              <button
                type="button"
                onClick={onPurge}
                aria-label={`Delete permanently ${title}`}
                className="rounded-md p-1.5 text-danger hover:bg-danger-soft"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          onMore && (
            <button
              type="button"
              onClick={onMore}
              aria-label={`Actions for ${title}`}
              className="rounded-md p-1.5 text-text-muted hover:bg-surface-hover hover:text-text"
            >
              <MoreVertical className="h-4 w-4" aria-hidden="true" />
            </button>
          )
        )}
      </div>
    </article>
  );
}
