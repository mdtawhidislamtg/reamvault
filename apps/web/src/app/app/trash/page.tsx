'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, DocumentCard, EmptyState, Modal, Toast } from '@/components/ui';

/** S09: Recycle Bin / Trash with full Restore and Permanent Delete (no 7-day forced cap). */
export default function RecycleBinPage() {
  const router = useRouter();
  const { store, previewState } = useDocScanner();
  const [confirmEmptyOpen, setConfirmEmptyOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const trashedDocs = previewState === 'empty' ? [] : store.listDocuments({ trashed: true });

  return (
    <AppShell
      title="Recycle Bin"
      onBack={() => router.push('/app')}
      headerActions={
        trashedDocs.length > 0 ? (
          <Button size="sm" variant="danger" onClick={() => setConfirmEmptyOpen(true)}>
            Empty Trash
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-4 max-w-3xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <div className="flex items-center justify-between text-xs text-text-muted">
          <span>Deleted documents stay recoverable until you permanently purge them (no 7-day cap).</span>
          <Badge tone="neutral">{trashedDocs.length} in Trash</Badge>
        </div>

        {trashedDocs.length === 0 ? (
          <EmptyState
            icon={<Trash2 className="h-5 w-5" aria-hidden="true" />}
            title="Recycle Bin is empty"
            description="Deleted documents and folders appear here so you can restore them anytime."
            actionLabel="Browse Library"
            onAction={() => router.push('/app/files')}
          />
        ) : (
          <div className="space-y-2.5">
            {trashedDocs.map((doc) => (
              <DocumentCard
                key={doc.id}
                variant="trash"
                title={doc.title}
                updatedAt={`Deleted ${doc.trashed_at?.slice(0, 10) ?? ''}`}
                pageCount={doc.page_count}
                sizeLabel={`${(doc.total_size_bytes / 1024 / 1024).toFixed(1)} MB`}
                onRestore={() => {
                  store.restoreDocument(doc.id);
                  setToastMsg(`Restored "${doc.title}" to original folder.`);
                }}
                onPurge={() => {
                  store.purgeDocument(doc.id);
                  setToastMsg(`Permanently deleted "${doc.title}".`);
                }}
              />
            ))}
          </div>
        )}
      </div>

      <Modal
        open={confirmEmptyOpen}
        onClose={() => setConfirmEmptyOpen(false)}
        title="Empty Recycle Bin?"
        description={`Permanently delete all ${trashedDocs.length} item(s) in Trash? This cannot be undone.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmEmptyOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                trashedDocs.forEach((d) => store.purgeDocument(d.id));
                setConfirmEmptyOpen(false);
                setToastMsg('Recycle Bin emptied.');
              }}
            >
              Delete Permanently
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-muted">All associated pages and OCR records for trashed items will be purged.</p>
      </Modal>
    </AppShell>
  );
}
