'use client';

import React, { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Camera,
  Crop,
  FileText,
  PenTool,
  RotateCw,
  ScanText,
  Share2,
  SlidersHorizontal,
  StickyNote,
} from 'lucide-react';
import { buildPreviewFilterCss } from '@docscanner/shared';
import { AppShell } from '@/components/app/app-shell';
import { ProtectedDocumentGate } from '@/components/app/protected-doc-gate';
import { useDocScanner } from '@/components/app/store-provider';
import {
  Badge,
  BottomActionToolbar,
  Button,
  EmptyState,
  IconButton,
  SegmentedToggle,
} from '@/components/ui';

/** S17: Single Page Detail Viewer with Image | Text toggle and dark action toolbar. */
export default function PageDetailView({ params }: { params: Promise<{ id: string; pageId: string }> }) {
  const { id, pageId } = use(params);
  const router = useRouter();
  const { snapshot, store } = useDocScanner();
  const doc = store.getDocument(id);
  const pages = store.getPagesForDocument(id);
  const pageIndex = pages.findIndex((p) => p.id === pageId);
  const page = pages[pageIndex];
  const ocr = page ? store.getOcrForPage(page.id) : undefined;
  const pageSigs = snapshot.pageSignatures.filter((s) => s.page_id === pageId);
  const pageAnns = snapshot.annotations.filter((a) => a.page_id === pageId);

  const [mode, setMode] = useState<'image' | 'text'>('image');

  if (!doc || !page) {
    return (
      <AppShell title="Page Viewer" onBack={() => router.push(`/app/docs/${id}`)}>
        <EmptyState
          icon={<FileText className="h-5 w-5" aria-hidden="true" />}
          title="Page not found"
          description="Return to the document overview to pick a valid page."
          actionLabel="Back to Document"
          onAction={() => router.push(`/app/docs/${id}`)}
        />
      </AppShell>
    );
  }

  return (
    <ProtectedDocumentGate doc={doc}>
    <AppShell
      title={`Page ${String(pageIndex + 1).padStart(2, '0')} · ${doc.title}`}
      onBack={() => router.push(`/app/docs/${id}`)}
      headerActions={
        <div className="flex items-center gap-1">
          <IconButton label="Re-crop page" onClick={() => router.push(`/app/crop?docId=${doc.id}`)}>
            <Crop className="h-4 w-4" aria-hidden="true" />
          </IconButton>
          <IconButton label="Share page" onClick={() => router.push(`/app/share/${doc.id}`)}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        </div>
      }
    >
      <div className="space-y-4 max-w-3xl mx-auto">
        <SegmentedToggle
          value={mode}
          onChange={setMode}
          variant="underline"
          options={[
            { value: 'image', label: 'Image' },
            { value: 'text', label: 'Text' },
          ]}
        />

        {mode === 'image' ? (
          <div className="relative rounded-lg border border-border bg-surface p-4 flex justify-center overflow-hidden">
            <div className="relative inline-block">
              <img
                src={page.image_data_url}
                alt={`${doc.title} page ${pageIndex + 1}`}
                style={{
                  filter: buildPreviewFilterCss(page.filter_mode, page.filter_params),
                  transform: `rotate(${page.rotation_deg}deg)`,
                }}
                className="max-h-[520px] w-auto rounded-sm bg-bg shadow-card"
              />
              {pageSigs.map((sig) => (
                <img
                  key={sig.id}
                  src={sig.snapshot_image_data_url}
                  alt="Applied signature overlay"
                  style={{
                    left: `${sig.x_norm * 100}%`,
                    top: `${sig.y_norm * 100}%`,
                    width: `${sig.width_norm * 100}%`,
                  }}
                  className="absolute pointer-events-none"
                />
              ))}
              {pageAnns.length > 0 && (
                <div className="absolute top-3 left-3">
                  <Badge tone="accent">{pageAnns.length} markup/note layer(s)</Badge>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-surface-elevated p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-text">Extracted OCR Text</h2>
              <Button size="sm" variant="primary" onClick={() => router.push(`/app/docs/${doc.id}/ocr`)}>
                Open Full OCR & Word Export
              </Button>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-sm text-text leading-relaxed bg-surface p-4 rounded-md border border-border">
              {ocr?.raw_text ?? 'No OCR text extracted yet for this page. Tap "Open Full OCR & Word Export" to run local or cloud OCR.'}
            </pre>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" leftIcon={<SlidersHorizontal className="h-4 w-4" />} onClick={() => router.push(`/app/enhance?docId=${doc.id}`)}>
            Filter & Enhance
          </Button>
          <Button size="sm" variant="secondary" leftIcon={<Camera className="h-4 w-4" />} onClick={() => router.push('/app/capture')}>
            Retake Page
          </Button>
        </div>

        <BottomActionToolbar
          variant="dark-viewer"
          actions={[
            {
              id: 'rotate',
              label: 'Rotate',
              icon: <RotateCw className="h-4 w-4" />,
              onClick: () => {
                const next = ((page.rotation_deg + 90) % 360) as 0 | 90 | 180 | 270;
                store.updatePage(page.id, { rotation_deg: next });
              },
            },
            {
              id: 'markup',
              label: 'Markup',
              icon: <PenTool className="h-4 w-4" />,
              onClick: () => router.push(`/app/docs/${doc.id}/markup?pageId=${page.id}`),
            },
            {
              id: 'word',
              label: 'Word',
              icon: <ScanText className="h-4 w-4" />,
              onClick: () => router.push(`/app/docs/${doc.id}/ocr?pageId=${page.id}`),
            },
            {
              id: 'signature',
              label: 'Signature',
              icon: <FileText className="h-4 w-4" />,
              onClick: () => router.push(`/app/docs/${doc.id}/sign?pageId=${page.id}`),
            },
            {
              id: 'note',
              label: 'Note',
              icon: <StickyNote className="h-4 w-4" />,
              onClick: () => router.push(`/app/docs/${doc.id}/markup?pageId=${page.id}&tool=note`),
            },
          ]}
        />
      </div>
    </AppShell>
    </ProtectedDocumentGate>
  );
}
