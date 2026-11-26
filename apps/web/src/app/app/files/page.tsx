'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FolderPlus, Grid, List, Lock, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import {
  Badge,
  Button,
  DocumentCard,
  EmptyState,
  FolderBreadcrumb,
  FolderTreeNode,
  IconButton,
  Input,
  Modal,
  PasswordField,
  TagChip,
} from '@/components/ui';

/** S04: Files & Nested Folders Library with sort, grid/list view, tag filters, and locked folders. */
export default function FilesLibraryPage() {
  const router = useRouter();
  const { snapshot, store, previewState } = useDocScanner();
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [unlockedFolders, setUnlockedFolders] = useState<string[]>([]);
  const [lockPromptFolderId, setLockPromptFolderId] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'size'>('updated');
  const [selectedTagId, setSelectedTagId] = useState<string | undefined>(undefined);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderLocked, setNewFolderLocked] = useState(false);

  const folders = store.listFolders(false);
  const activeFolder = folders.find((f) => f.id === activeFolderId);

  const rawDocs = previewState === 'empty'
    ? []
    : store.listDocuments({
        folderId: activeFolderId === null ? undefined : activeFolderId,
        tagId: selectedTagId,
        trashed: false,
      });

  const docs = [...rawDocs].sort((a, b) => {
    if (sortBy === 'name') return a.title.localeCompare(b.title);
    if (sortBy === 'size') return b.total_size_bytes - a.total_size_bytes;
    return b.updated_at.localeCompare(a.updated_at);
  });

  const handleOpenFolder = (folderId: string | null) => {
    if (!folderId) {
      setActiveFolderId(null);
      return;
    }
    const target = folders.find((f) => f.id === folderId);
    if (target?.is_locked && !unlockedFolders.includes(folderId)) {
      setLockPromptFolderId(folderId);
      setPinInput('');
      setPinError(null);
      return;
    }
    setActiveFolderId(folderId);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    store.createFolder(newFolderName.trim(), activeFolderId, newFolderLocked);
    setNewFolderName('');
    setNewFolderLocked(false);
    setNewFolderOpen(false);
  };

  return (
    <AppShell
      title="Files & Folders"
      headerActions={
        <div className="flex items-center gap-1">
          <IconButton label="New folder" onClick={() => setNewFolderOpen(true)}>
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
          </IconButton>
          <IconButton
            label={viewMode === 'list' ? 'Switch to grid view' : 'Switch to list view'}
            onClick={() => setViewMode((v) => (v === 'list' ? 'grid' : 'list'))}
          >
            {viewMode === 'list' ? <Grid className="h-4 w-4" aria-hidden="true" /> : <List className="h-4 w-4" aria-hidden="true" />}
          </IconButton>
        </div>
      }
    >
      <div className="space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
          <FolderBreadcrumb
            items={[
              { id: 'root', label: 'All Files' },
              ...(activeFolder ? [{ id: activeFolder.id, label: activeFolder.name }] : []),
            ]}
            onNavigate={(id) => handleOpenFolder(id === 'root' ? null : id)}
          />

          <div className="flex items-center gap-2">
            <label className="text-xs text-text-muted flex items-center gap-1.5">
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'updated' | 'name' | 'size')}
                className="h-8 rounded-md border border-border-input bg-bg px-2 text-xs text-text"
              >
                <option value="updated">Modified Date</option>
                <option value="name">Title A-Z</option>
                <option value="size">File Size</option>
              </select>
            </label>
          </div>
        </div>

        {/* Folder List */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 min-w-0">
          {folders.map((fld) => (
            <div key={fld.id} className="min-w-0 rounded-md border border-border bg-surface p-1">
              <FolderTreeNode
                label={fld.name}
                active={activeFolderId === fld.id}
                locked={fld.is_locked}
                onSelect={() => handleOpenFolder(fld.id)}
              />
            </div>
          ))}
        </div>

        {/* Tag Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5">
          <TagChip
            label="All Tags"
            variant="filter"
            selected={!selectedTagId}
            onToggle={() => setSelectedTagId(undefined)}
          />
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

        {selectedDocIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-accent-soft px-4 py-2 text-xs font-medium text-accent-text">
            <span>{selectedDocIds.length} document(s) selected</span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const first = selectedDocIds[0];
                  router.push(`/app/pdf-tools?merge=${selectedDocIds.join(',')}&focus=${first}`);
                }}
              >
                Merge Selected
              </Button>
              <Button
                size="sm"
                variant="danger"
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => {
                  selectedDocIds.forEach((did) => store.trashDocument(did));
                  setSelectedDocIds([]);
                }}
              >
                Move to Trash
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelectedDocIds([])}>Clear</Button>
            </div>
          </div>
        )}

        {docs.length === 0 ? (
          <EmptyState
            icon={<FolderPlus className="h-5 w-5" aria-hidden="true" />}
            title="This folder is empty"
            description="Capture a scan, import a PDF, or clear your active tag filters."
            actionLabel="Scan Document"
            onAction={() => router.push('/app/capture')}
          />
        ) : (
          <div className={viewMode === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3' : 'space-y-2.5'}>
            {docs.map((doc) => (
              <DocumentCard
                key={doc.id}
                variant={viewMode}
                selectable
                selected={selectedDocIds.includes(doc.id)}
                onToggleSelect={() =>
                  setSelectedDocIds((prev) =>
                    prev.includes(doc.id) ? prev.filter((x) => x !== doc.id) : [...prev, doc.id],
                  )
                }
                title={doc.title}
                updatedAt={doc.updated_at.slice(0, 10)}
                pageCount={doc.page_count}
                sizeLabel={`${(doc.total_size_bytes / 1024 / 1024).toFixed(1)} MB`}
                isLocked={doc.is_password_protected}
                tags={doc.tag_ids.map((tid) => snapshot.tags.find((t) => t.id === tid)?.name ?? '').filter(Boolean)}
                onOpen={() => router.push(`/app/docs/${doc.id}`)}
                onMore={() => router.push(`/app/share/${doc.id}`)}
              />
            ))}
          </div>
        )}
      </div>

      <Modal open={newFolderOpen} onClose={() => setNewFolderOpen(false)} title="Create Folder">
        <form onSubmit={handleCreateFolder} className="space-y-4">
          <Input label="Folder Name" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} placeholder="e.g. 2027 Vendor Invoices" required />
          <label className="flex items-center gap-2 text-xs text-text cursor-pointer">
            <input type="checkbox" checked={newFolderLocked} onChange={(e) => setNewFolderLocked(e.target.checked)} />
            Lock folder with workspace PIN
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setNewFolderOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Folder</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(lockPromptFolderId)}
        onClose={() => setLockPromptFolderId(null)}
        title="Unlock Private Folder"
        description="Enter your PIN (demo: 2468) to inspect locked documents."
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <Lock className="h-4 w-4 text-accent-text" aria-hidden="true" />
            <Badge tone="neutral">Private Vault</Badge>
          </div>
          <PasswordField label="Folder PIN" value={pinInput} onChange={(e) => setPinInput(e.target.value)} error={pinError ?? undefined} />
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              if (pinInput === (snapshot.user.app_lock_pin ?? '2468') && lockPromptFolderId) {
                setUnlockedFolders((prev) => [...prev, lockPromptFolderId]);
                setActiveFolderId(lockPromptFolderId);
                setLockPromptFolderId(null);
              } else {
                setPinError('Incorrect folder PIN.');
              }
            }}
          >
            Unlock
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
}
