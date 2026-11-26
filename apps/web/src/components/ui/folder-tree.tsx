'use client';

import React from 'react';
import { ChevronDown, ChevronRight, Folder, Lock } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface BreadcrumbItem {
  id: string;
  label: string;
}

/** Accessible horizontal breadcrumb trail for nested folders. */
export function FolderBreadcrumb({
  items,
  onNavigate,
}: {
  items: BreadcrumbItem[];
  onNavigate: (id: string) => void;
}) {
  return (
    <nav aria-label="Folder breadcrumb" className="flex max-w-full min-w-0 items-center gap-1 text-sm overflow-x-auto py-1">
      {items.map((item, idx) => {
        const isCurrent = idx === items.length - 1;
        return (
          <React.Fragment key={item.id}>
            {idx > 0 && <ChevronRight className="h-4 w-4 text-text-muted shrink-0" aria-hidden="true" />}
            <button
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isCurrent ? 'location' : undefined}
              className={cn(
                'rounded-sm px-2 py-1 whitespace-nowrap transition-colors',
                isCurrent ? 'font-semibold text-text bg-surface' : 'text-text-muted hover:text-text hover:bg-surface-hover',
              )}
            >
              {item.label}
            </button>
          </React.Fragment>
        );
      })}
    </nav>
  );
}

export interface FolderTreeNodeProps {
  label: string;
  depth?: number;
  expanded?: boolean;
  active?: boolean;
  locked?: boolean;
  hasChildren?: boolean;
  dragOver?: boolean;
  onSelect?: () => void;
  onToggleExpand?: () => void;
}

/** Collapsible sidebar folder node supporting locked, active, and drag-over states. */
export function FolderTreeNode({
  label,
  depth = 0,
  expanded = false,
  active = false,
  locked = false,
  hasChildren = false,
  dragOver = false,
  onSelect,
  onToggleExpand,
}: FolderTreeNodeProps) {
  return (
    <div
      style={{ paddingLeft: `${depth * 16 + 8}px` }}
      className={cn(
        'flex items-center gap-1.5 h-9 pr-2 min-w-0 w-full overflow-hidden rounded-sm text-sm transition-colors',
        active ? 'bg-accent-soft text-accent-text font-semibold' : 'text-text hover:bg-surface-hover',
        dragOver && 'border border-dashed border-accent bg-accent-soft/60',
      )}
    >
      {hasChildren ? (
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={expanded}
          aria-label={expanded ? `Collapse ${label}` : `Expand ${label}`}
          className="rounded-sm p-0.5 text-text-muted hover:text-text"
        >
          {expanded ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}
        </button>
      ) : (
        <span className="w-5 shrink-0" aria-hidden="true" />
      )}

      <button
        type="button"
        onClick={onSelect}
        className="flex flex-1 items-center gap-2 min-w-0 text-left focus-visible:outline-none"
      >
        <Folder className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{label}</span>
        {locked && <Lock className="h-3.5 w-3.5 ml-auto text-text-muted shrink-0" aria-label="Locked folder" />}
      </button>
    </div>
  );
}
