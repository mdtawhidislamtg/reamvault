'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  FileText,
  Lock,
  MoreVertical,
  Plus,
  ScanText,
  Share2,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import {
  Badge,
  BottomActionToolbar,
  Button,
  EmptyState,
  IconButton,
  Input,
  Modal,
  PasswordField,
  TagChip,
} from '@/components/ui';

/** S16: Multi-page Document Detail, Page Reorder, Batch Actions & Overflow Sheet. */
export default function DocumentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { snapshot, store } = useDocScanner();
  const doc = store.getDocument(id);
  const pages = store.getPagesForDocument(id);

  const [unlocked, setUnlocked] = useState(!doc?.is_password_protected);
  const [pwdAttempt, setPwdAttempt] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(doc?.title ?? '');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [moreOpen, setMoreOpen] = useState(false);

  if (!doc) {
    return (
      <AppShell title="Document" onBack={() => router.push('/app')}>
        <EmptyState
          icon={<FileText className="h-5 w-5" aria-hidden="true" />}
          title="Document not found"
          description="This file may have been deleted or purged from Trash."
          actionLabel="Back to Home"
          onAction={() => router.push('/app')}
        />
      </AppShell>
    );
  }

  if (!unlocked) {
    return (
      <AppShell title={doc.title} onBack={() => router.push('/app')}>
        <div className="mx-auto max-w-sm rounded-lg border border-border bg-surface-elevated p-6 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-text">
            <Lock className="h-5 w-5 text-accent-text" aria-hidden="true" />
            <h2 className="text-base font-semibold">Protected Document</h2>
          </div>
          <p className="text-xs text-text-muted">Enter the document password to inspect pages (seed demo: demo-password).</p>
          <PasswordField
            label="Access Password"
            value={pwdAttempt}
            onChange={(e) => setPwdAttempt(e.target.value)}
            error={pwdError ?? undefined}
          />
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              if (pwdAttempt === (doc.pdf_password ?? 'demo-password')) {
                setUnlocked(true);
                setPwdError(null);
              } else {
                setPwdError('Incorrect document password.');
              }
            }}
          >
            Unlock Document
          </Button>
        </div>
      </AppShell>
    );
  }

  const movePage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pages.length) return;
    const ids = pages.map((p) => p.id);
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    store.reorderPages(doc.id, ids);
  };

  const toggleSelect = (pid: string) => {
    setSelectedIds((prev) => (prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]));
  };

  return (
    <AppShell
      title={doc.title}
      onBack={() => router.push('/app')}
      headerActions={
        <IconButton label="Document options" onClick={() => setMoreOpen(true)}>
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </IconButton>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4">
          <div className="min-w-0 flex-1 space-y-2">
            {editingTitle ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (titleDraft.trim()) store.updateDocument(doc.id, { title: titleDraft.trim() });
                  setEditingTitle(false);
                }}
                className="flex items-center gap-2"
              >
                <Input value={titleDraft} onChange={(e) => setTitleDraft(e.target.value)} aria-label="Document title" />
                <Button type="submit" size="sm">Save</Button>
              </form>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-text break-words">{doc.title}</h2>
                <Button size="sm" variant="ghost" onClick={() => { setTitleDraft(doc.title); setEditingTitle(true); }}>
                  Rename
                </Button>
                {doc.doc_type === 'imported_pdf' && <Badge tone="accent">Imported PDF</Badge>}
                {doc.is_password_protected && <Badge tone="warning">Encrypted</Badge>}
              </div>
            )}
            <div className="flex flex-wrap gap-1.5">
              {snapshot.tags.map((t) => (
                <TagChip
                  key={t.id}
                  label={t.name}
                  variant="filter"
                  selected={doc.tag_ids.includes(t.id)}
                  onToggle={() => store.toggleDocumentTag(doc.id, t.id)}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => router.push(`/app/docs/${doc.id}/pdf`)}>
              PDF Preview
            </Button>
            <Button size="sm" variant="primary" onClick={() => router.push(`/app/share/${doc.id}`)}>
              Share / Export
            </Button>
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-accent-soft px-4 py-2 text-xs font-medium text-accent-text">
            <span>{selectedIds.length} page(s) selected</span>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => store.batchUpdatePages(doc.id, selectedIds, { rotation_deg: 90 })}>
                Batch Rotate 90°
              </Button>
              <Button size="sm" variant="secondary" onClick={() => router.push(`/app/enhance?docId=${doc.id}`)}>
                Batch Filter
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>Clear</Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {pages.map((pg, idx) => (
            <div key={pg.id} className="rounded-md border border-border bg-surface-elevated p-2.5 shadow-card flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs text-text-muted">
                <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-text">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(pg.id)}
                    onChange={() => toggleSelect(pg.id)}
                    aria-label={`Select page ${idx + 1}`}
                  />
                  Page {String(idx + 1).padStart(2, '0')}
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move page ${idx + 1} earlier`}
                    disabled={idx === 0}
                    onClick={() => movePage(idx, -1)}
                    className="rounded-sm p-1 hover:bg-surface-hover disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move page ${idx + 1} later`}
                    disabled={idx === pages.length - 1}
                    onClick={() => movePage(idx, 1)}
                    className="rounded-sm p-1 hover:bg-surface-hover disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <Link href={`/app/docs/${doc.id}/pages/${pg.id}`} className="block overflow-hidden rounded-sm border border-border bg-surface">
                <img
                  src={pg.image_data_url}
                  alt={`${doc.title} page ${idx + 1}`}
                  style={{ transform: `rotate(${pg.rotation_deg}deg)` }}
                  className="aspect-[3/4] w-full object-contain bg-bg"
                />
              </Link>
            </div>
          ))}
        </div>

        <BottomActionToolbar
          variant="light-card"
          actions={[
            { id: 'add', label: 'Add Page', icon: <Plus className="h-4 w-4" />, onClick: () => router.push('/app/capture') },
            { id: 'pdf', label: 'PDF', icon: <FileText className="h-4 w-4" />, onClick: () => router.push(`/app/docs/${doc.id}/pdf`) },
            { id: 'ocr', label: 'OCR / Word', icon: <ScanText className="h-4 w-4" />, onClick: () => router.push(`/app/docs/${doc.id}/ocr`) },
            { id: 'share', label: 'Share', icon: <Share2 className="h-4 w-4" />, onClick: () => router.push(`/app/share/${doc.id}`) },
          ]}
        />
      </div>

      <Modal
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        variant="bottom-sheet"
        title={doc.title}
        description="Document-level actions (watermark-free & unlimited)"
      >
        <div className="grid gap-2">
          <Button variant="secondary" onClick={() => { setMoreOpen(false); router.push(`/app/docs/${doc.id}/pdf`); }}>
            PDF Settings & Access Password
          </Button>
          <Button variant="secondary" onClick={() => { setMoreOpen(false); router.push(`/app/collage?docId=${doc.id}`); }}>
            Collage / Jigsaw & Long Image
          </Button>
          <Button variant="secondary" onClick={() => { setMoreOpen(false); router.push(`/dashboard/docs/${doc.id}`); }}>
            Open in Desktop Web Editor
          </Button>
          <Button
            variant="danger"
            leftIcon={<Trash2 className="h-4 w-4" />}
            onClick={() => {
              store.trashDocument(doc.id);
              setMoreOpen(false);
              router.push('/app/trash');
            }}
          >
            Move to Recycle Bin
          </Button>
        </div>
      </Modal>
    </AppShell>
  );
}
