'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Camera,
  CreditCard,
  Eraser,
  FilePlus2,
  FileStack,
  FileText,
  ScanText,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, DocumentCard, EmptyState, SearchInput } from '@/components/ui';

const QUICK_TILES = [
  { href: '/app/capture', label: 'Smart Scan', icon: Camera },
  { href: '/app/import', label: 'Import Images/PDF', icon: Upload },
  { href: '/app/capture/id', label: 'ID Card Copy', icon: CreditCard },
  { href: '/app/capture/book', label: 'Book Mode', icon: BookOpen },
  { href: '/app/pdf-tools', label: 'PDF Tools', icon: FileStack },
  { href: '/app/ai-tools', label: 'Test Eraser', icon: Eraser },
  { href: '/app/capture?mode=extract_text', label: 'Extract Text', icon: ScanText },
  { href: '/app/collage', label: 'Collage / A4', icon: FilePlus2 },
];

/** S03: Home Dashboard showing search bar, quick-action tiles, and recent documents. */
export default function MobileHomePage() {
  const router = useRouter();
  const { snapshot, store, previewState } = useDocScanner();
  const [query, setQuery] = useState('');

  const activeDocs = previewState === 'empty'
    ? []
    : store.listDocuments({ trashed: false, query });

  return (
    <AppShell
      title="Home"
      headerActions={
        <Button size="sm" variant="primary" leftIcon={<Camera className="h-4 w-4" />} onClick={() => router.push('/app/capture')}>
          Scan
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <SearchInput
              label="Quick search"
              placeholder="Search titles, tags, or OCR text..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery('')}
            />
          </div>
          <Link href="/app/search">
            <Button variant="secondary" size="md">Advanced Filters</Button>
          </Link>
        </div>

        <section aria-label="Quick scan and PDF tools">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {QUICK_TILES.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link
                  key={tile.href}
                  href={tile.href}
                  className="flex items-center gap-2.5 rounded-md border border-border bg-surface-elevated p-3 shadow-card transition-colors hover:border-accent hover:bg-accent-soft/40"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-text">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-text leading-tight">{tile.label}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-text">Recent Documents</h2>
              <Badge tone="neutral">{activeDocs.length}</Badge>
            </div>
            <Link href="/app/files" className="text-xs font-semibold text-accent-text hover:underline">
              View All Folders
            </Link>
          </div>

          {activeDocs.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" aria-hidden="true" />}
              title={query ? 'No matching documents' : 'No scanned documents yet'}
              description={
                query
                  ? 'Try clearing filters or searching another OCR keyword.'
                  : 'Tap Scan to capture paper documents, receipts, IDs, or import existing PDFs.'
              }
              actionLabel={query ? 'Clear Search' : 'Scan First Document'}
              onAction={() => (query ? setQuery('') : router.push('/app/capture'))}
            />
          ) : (
            <div className="space-y-2.5">
              {activeDocs.map((doc) => {
                const tagNames = doc.tag_ids
                  .map((tid) => snapshot.tags.find((t) => t.id === tid)?.name)
                  .filter((x): x is string => Boolean(x));
                return (
                  <DocumentCard
                    key={doc.id}
                    title={doc.title}
                    updatedAt={doc.updated_at.slice(0, 10)}
                    pageCount={doc.page_count}
                    sizeLabel={`${(doc.total_size_bytes / 1024 / 1024).toFixed(1)} MB`}
                    syncStatus={
                      doc.sync_status === 'synced'
                        ? 'synced'
                        : doc.sync_status === 'pending_upload'
                          ? 'syncing'
                          : 'error'
                    }
                    isLocked={doc.is_password_protected}
                    tags={tagNames}
                    onOpen={() => router.push(`/app/docs/${doc.id}`)}
                    onMore={() => router.push(`/app/share/${doc.id}`)}
                  />
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
