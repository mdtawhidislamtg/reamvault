'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Camera,
  CloudOff,
  FileStack,
  FolderOpen,
  Globe,
  Home,
  LayoutDashboard,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  User,
  Users,
  Wrench,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { Badge, BottomNavigationBar, Button, EmptyState, Toast, TopAppBar, type PrimaryTab } from '@/components/ui';
import { useDocScanner } from './store-provider';

const NAV_ITEMS = [
  { href: '/app', label: 'Home', icon: Home },
  { href: '/app/files', label: 'Files & Folders', icon: FolderOpen },
  { href: '/app/search', label: 'Search & Tags', icon: Search },
  { href: '/app/shared', label: 'Shared Hub', icon: Users },
  { href: '/app/tools', label: 'Tools Hub', icon: Wrench },
  { href: '/app/pdf-tools', label: 'PDF Suite', icon: FileStack },
  { href: '/app/ai-tools', label: 'AI Utilities', icon: Sparkles },
  { href: '/app/trash', label: 'Recycle Bin', icon: Trash2 },
  { href: '/app/me', label: 'Me & Settings', icon: User },
  { href: '/dashboard', label: 'Web Dashboard', icon: LayoutDashboard },
  { href: '/', label: 'Web Landing', icon: Globe },
];

function inferPrimaryTab(pathname: string): PrimaryTab {
  if (pathname.startsWith('/app/files') || pathname.startsWith('/app/docs') || pathname.startsWith('/app/search')) return 'files';
  if (pathname.startsWith('/app/tools') || pathname.startsWith('/app/pdf-tools') || pathname.startsWith('/app/ai-tools')) return 'tools';
  if (pathname.startsWith('/app/me') || pathname.startsWith('/app/trash') || pathname.startsWith('/app/lock')) return 'me';
  return 'home';
}

/** Skeleton placeholder grid shown during loading states. */
export function ScreenSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading content">
      <div className="h-10 w-2/3 rounded-md bg-surface" />
      <div className="grid gap-3 md:grid-cols-2">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-20 rounded-md border border-border bg-surface p-3" />
        ))}
      </div>
    </div>
  );
}

/** Unified responsive shell adapting cleanly between 390px mobile app chrome and 1440px desktop sidebar. */
export function AppShell({
  title,
  onBack,
  headerActions,
  hideMobileNav = false,
  children,
}: {
  title: string;
  onBack?: () => void;
  headerActions?: React.ReactNode;
  hideMobileNav?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { snapshot, offline, setOffline, previewState, setPreviewState, store } = useDocScanner();
  const pendingCount = snapshot.syncQueue.filter((s) => s.state === 'pending').length;

  const handleTabSelect = (tab: PrimaryTab) => {
    if (tab === 'home') router.push('/app');
    else if (tab === 'files') router.push('/app/files');
    else if (tab === 'tools') router.push('/app/tools');
    else router.push('/app/me');
  };

  return (
    <div className="min-h-screen flex bg-bg text-text">
      {/* Desktop Sidebar (1440px layout) */}
      <aside className="hidden lg:flex w-sidebar shrink-0 flex-col border-r border-border bg-surface p-4 gap-4">
        <div className="flex items-center justify-between px-2">
          <Link href="/app" className="text-base font-bold text-text tracking-tight">
            DocScanner Suite
          </Link>
          <Badge tone="success">Free</Badge>
        </div>

        <Button
          variant="primary"
          size="md"
          leftIcon={<Camera className="h-4 w-4" />}
          onClick={() => router.push('/app/capture')}
        >
          New Scan
        </Button>

        <nav aria-label="Workspace navigation" className="flex-1 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-accent-soft text-accent-text font-semibold'
                    : 'text-text-muted hover:bg-surface-hover hover:text-text',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="rounded-md border border-border bg-bg p-3 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-medium text-text">Sync Status</span>
            <Badge tone={offline ? 'warning' : pendingCount > 0 ? 'accent' : 'success'}>
              {offline ? 'Offline' : pendingCount > 0 ? `${pendingCount} Queued` : 'Synced'}
            </Badge>
          </div>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              className="flex-1"
              onClick={() => setOffline(!offline)}
            >
              {offline ? 'Go Online' : 'Simulate Offline'}
            </Button>
            {pendingCount > 0 && !offline && (
              <Button
                size="sm"
                variant="ghost"
                aria-label="Sync now"
                onClick={() => store.flushSyncQueue()}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Viewport Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <TopAppBar
          title={title}
          onBack={onBack}
          actions={
            <div className="flex items-center gap-2">
              {offline && (
                <Badge tone="warning">
                  <CloudOff className="h-3 w-3" aria-hidden="true" />
                  Offline
                </Badge>
              )}
              {headerActions}
            </div>
          }
        />

        <main className="flex-1 w-full mx-auto max-w-content px-4 py-5 pb-24 lg:pb-8">
          {previewState === 'loading' ? (
            <ScreenSkeleton />
          ) : previewState === 'error' ? (
            <div className="space-y-4">
              <Toast
                variant="error"
                message="Unable to load workspace data. Verify local storage or retry."
                actionLabel="Retry"
                onAction={() => setPreviewState('normal')}
              />
            </div>
          ) : previewState === 'no-permission' ? (
            <EmptyState
              icon={<Lock className="h-5 w-5" aria-hidden="true" />}
              title="Permission required"
              description="Access to this resource or device sensor is restricted. Grant permission or sign in as an editor."
              actionLabel="Restore Access"
              onAction={() => setPreviewState('normal')}
            />
          ) : (
            children
          )}
        </main>

        {/* Mobile Bottom Nav (390px layout) */}
        {!hideMobileNav && (
          <div className="fixed inset-x-0 bottom-0 z-30 lg:hidden">
            <BottomNavigationBar
              activeTab={inferPrimaryTab(pathname)}
              onSelectTab={handleTabSelect}
              onScan={() => router.push('/app/capture')}
              toolsBadgeCount={snapshot.jobs.length}
            />
          </div>
        )}
      </div>
    </div>
  );
}
