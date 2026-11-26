'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FolderOpen, HardDrive, Search, Share2, Tag as TagIcon, Trash2, Users } from 'lucide-react';
import { useDocScanner } from '@/components/app/store-provider';
import {
  Badge,
  Button,
  DocumentCard,
  Dropzone,
  EmptyState,
  FolderTreeNode,
  SearchInput,
  TagChip,
  Toast,
} from '@/components/ui';

type WebSection = 'my_docs' | 'shared' | 'tags' | 'trash';

/** S28: Web Cloud Dashboard mirroring My Documents, Shared with me, Tags, Trash & Direct Upload. */
export default function WebDashboardPage() {
  const router = useRouter();
  const { snapshot, store, previewState } = useDocScanner();
  const [section, setSection] = useState<WebSection>('my_docs');
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [selectedTagId, setSelectedTagId] = useState<string | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const folders = store.listFolders(false);
  const docs = previewState === 'empty'
    ? []
    : section === 'trash'
      ? store.listDocuments({ trashed: true, query })
      : store.listDocuments({
          trashed: false,
          folderId: activeFolderId === null ? undefined : activeFolderId,
          tagId: selectedTagId,
          query,
        });

  const handleWebUpload = (files: FileList) => {
    const file = files[0];
    if (!file) return;
    setUploadProgress(50);
    setTimeout(() => {
      const created = store.createDocument({
        title: file.name.replace(/\.[^.]+$/, ''),
        folder_id: activeFolderId,
        doc_type: file.name.endsWith('.pdf') ? 'imported_pdf' : 'scan',
        source_format: file.name.endsWith('.pdf') ? 'pdf' : 'image',
        pages: [{ image_data_url: snapshot.pages[0]?.image_data_url ?? '' }],
      });
      setUploadProgress(null);
      setToastMsg(`Uploaded "${created.title}" to web cloud library.`);
    }, 150);
  };

  return (
    <div className="min-h-screen flex bg-bg text-text">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-sidebar shrink-0 flex-col border-r border-border bg-surface p-4 gap-5">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-base font-bold text-text">DocScanner Web</Link>
          <Badge tone="success">Free</Badge>
        </div>

        <nav aria-label="Web dashboard sections" className="space-y-1">
          {(
            [
              ['my_docs', 'My Documents', FolderOpen],
              ['shared', 'Shared with me', Users],
              ['tags', 'Tags', TagIcon],
              ['trash', 'Trash', Trash2],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSection(id);
                if (id !== 'tags') setSelectedTagId(undefined);
              }}
              className={
                section === id
                  ? 'flex w-full items-center gap-2.5 rounded-md bg-accent-soft px-3 py-2 text-sm font-semibold text-accent-text'
                  : 'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-text-muted hover:bg-surface-hover hover:text-text'
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="space-y-1 border-t border-border pt-3">
          <p className="px-2 text-xs font-semibold uppercase tracking-wide text-text-muted">Folders</p>
          <FolderTreeNode label="All Folders" active={activeFolderId === null} onSelect={() => setActiveFolderId(null)} />
          {folders.map((fld) => (
            <FolderTreeNode
              key={fld.id}
              label={fld.name}
              locked={fld.is_locked}
              active={activeFolderId === fld.id}
              onSelect={() => {
                setSection('my_docs');
                setActiveFolderId(fld.id);
              }}
            />
          ))}
        </div>

        <div className="mt-auto rounded-md border border-border bg-bg p-3 text-xs space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-text">
            <HardDrive className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
            Cloud Storage
          </div>
          <p className="text-text-muted">
            {(snapshot.user.storage_used_bytes / 1024 / 1024).toFixed(2)} MB used · Unlimited on own R2/S3
          </p>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="min-h-header border-b border-border px-4 py-2 sm:px-6 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <h1 className="sr-only">DocScanner Web Cloud Dashboard</h1>
          <div className="flex-1 min-w-[200px] max-w-md">
            <SearchInput
              placeholder="Search Web Library & OCR text..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery('')}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/tools/merge-pdf">
              <Button size="sm" variant="secondary">Online PDF Tools</Button>
            </Link>
            <Link href="/app">
              <Button size="sm" variant="primary">Mobile App View</Button>
            </Link>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-5 max-w-content">
          {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

          {section === 'my_docs' && (
            <Dropzone
              hint="Upload local PDFs, JPGs, or PNGs straight into your synced cloud library."
              progress={uploadProgress}
              activeFilename="Uploading document..."
              onFilesSelected={handleWebUpload}
            />
          )}

          {section === 'tags' && (
            <div className="flex flex-wrap gap-2">
              {snapshot.tags.map((t) => (
                <TagChip
                  key={t.id}
                  label={t.name}
                  variant="filter"
                  selected={selectedTagId === t.id}
                  onToggle={() => setSelectedTagId((prev) => (prev === t.id ? undefined : t.id))}
                />
              ))}
            </div>
          )}

          {docs.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" aria-hidden="true" />}
              title="No documents in this view"
              description="Upload a file above or capture a scan on your mobile device to see it appear here."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 min-w-0">
              {docs.map((doc) => (
                <DocumentCard
                  key={doc.id}
                  variant={section === 'trash' ? 'trash' : section === 'shared' ? 'shared' : 'list'}
                  sharedRole={section === 'shared' ? 'commenter' : undefined}
                  title={doc.title}
                  updatedAt={doc.updated_at.slice(0, 10)}
                  pageCount={doc.page_count}
                  sizeLabel={`${(doc.total_size_bytes / 1024 / 1024).toFixed(1)} MB`}
                  tags={doc.tag_ids.map((tid) => snapshot.tags.find((t) => t.id === tid)?.name ?? '').filter(Boolean)}
                  onOpen={() => router.push(`/dashboard/docs/${doc.id}`)}
                  onMore={() => router.push(`/app/share/${doc.id}`)}
                  onRestore={() => store.restoreDocument(doc.id)}
                  onPurge={() => store.purgeDocument(doc.id)}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
