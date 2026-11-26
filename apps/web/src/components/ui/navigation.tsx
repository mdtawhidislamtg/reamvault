'use client';

import React from 'react';
import { ArrowLeft, Camera, FolderOpen, Home, User, Wrench } from 'lucide-react';
import { cn } from '@/lib/cn';
import { IconButton } from './button';

export interface TopAppBarProps {
  title: string;
  variant?: 'default' | 'selection' | 'dark-camera';
  onBack?: () => void;
  actions?: React.ReactNode;
}

/** Standardized header bar across mobile & web sub-views and dark camera/viewer screens. */
export function TopAppBar({ title, variant = 'default', onBack, actions }: TopAppBarProps) {
  const isDark = variant === 'dark-camera';
  return (
    <header
      className={cn(
        'flex h-header items-center justify-between gap-3 px-4 border-b transition-colors',
        isDark
          ? 'bg-camera text-text-on-dark border-surface-dark'
          : variant === 'selection'
            ? 'bg-accent-soft text-accent-text border-accent/30'
            : 'bg-bg text-text border-border',
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        {onBack && (
          <IconButton
            label="Back"
            variant={isDark ? 'dark' : 'ghost'}
            onClick={onBack}
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </IconButton>
        )}
        <h1 className="text-base font-semibold truncate">{title}</h1>
      </div>
      {actions && <div className="flex items-center gap-1.5 shrink-0">{actions}</div>}
    </header>
  );
}

export type PrimaryTab = 'home' | 'files' | 'tools' | 'me';

/** Mobile 4-tab primary navigation bar with elevated Camera scan FAB. */
export function BottomNavigationBar({
  activeTab,
  onSelectTab,
  onScan,
  toolsBadgeCount = 0,
}: {
  activeTab: PrimaryTab;
  onSelectTab: (tab: PrimaryTab) => void;
  onScan: () => void;
  toolsBadgeCount?: number;
}) {
  const items: Array<{ id: PrimaryTab; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Home', icon: <Home className="h-5 w-5" aria-hidden="true" /> },
    { id: 'files', label: 'Files', icon: <FolderOpen className="h-5 w-5" aria-hidden="true" /> },
    { id: 'tools', label: 'Tools', icon: <Wrench className="h-5 w-5" aria-hidden="true" /> },
    { id: 'me', label: 'Me', icon: <User className="h-5 w-5" aria-hidden="true" /> },
  ];

  const leftItems = items.slice(0, 2);
  const rightItems = items.slice(2);

  const renderTab = (item: { id: PrimaryTab; label: string; icon: React.ReactNode }) => {
    const isActive = item.id === activeTab;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'relative flex flex-1 flex-col items-center justify-center gap-0.5 h-full text-xs font-medium transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
          isActive ? 'text-accent-text font-semibold' : 'text-text-muted hover:text-text',
        )}
      >
        {item.icon}
        <span>{item.label}</span>
        {item.id === 'tools' && toolsBadgeCount > 0 && (
          <span className="absolute top-1.5 right-4 rounded-pill bg-accent px-1.5 text-[10px] font-bold text-on-accent">
            {toolsBadgeCount}
          </span>
        )}
      </button>
    );
  };

  return (
    <nav
      aria-label="Primary"
      className="relative flex h-bottom-nav items-center justify-between border-t border-border bg-surface-elevated px-2 shadow-card"
    >
      {leftItems.map(renderTab)}
      <div className="flex items-center justify-center px-3 -mt-5">
        <IconButton label="Scan document" variant="fab" size="fab" onClick={onScan}>
          <Camera className="h-6 w-6" aria-hidden="true" />
        </IconButton>
      </div>
      {rightItems.map(renderTab)}
    </nav>
  );
}

export interface ToolbarAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/** Page/document action toolbar supporting dark-viewer and light-card surfaces. */
export function BottomActionToolbar({
  actions,
  variant = 'dark-viewer',
  ariaLabel = 'Document actions',
}: {
  actions: ToolbarAction[];
  variant?: 'dark-viewer' | 'light-card';
  ariaLabel?: string;
}) {
  const isDark = variant === 'dark-viewer';
  return (
    <div
      role="toolbar"
      aria-label={ariaLabel}
      className={cn(
        'flex h-action-bar items-center justify-around px-2',
        isDark
          ? 'bg-surface-dark text-text-on-dark'
          : 'bg-surface-elevated text-text border-t border-border shadow-pop rounded-md',
      )}
    >
      {actions.map((act) => (
        <button
          key={act.id}
          type="button"
          disabled={act.disabled}
          aria-pressed={act.active}
          onClick={act.onClick}
          className={cn(
            'flex flex-1 flex-col items-center justify-center gap-1 h-12 rounded-sm text-xs font-medium transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
            'disabled:opacity-45 disabled:pointer-events-none',
            isDark
              ? act.active
                ? 'bg-accent text-on-accent'
                : 'text-text-on-dark hover:bg-camera/40'
              : act.active
                ? 'text-accent-text bg-accent-soft'
                : 'text-text-muted hover:text-text hover:bg-surface-hover',
          )}
        >
          <span aria-hidden="true">{act.icon}</span>
          <span className="truncate max-w-full px-1">{act.label}</span>
        </button>
      ))}
    </div>
  );
}
