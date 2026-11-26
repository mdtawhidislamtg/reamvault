'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Download, Link2, MessageSquare, PenTool, ScanText } from 'lucide-react';
import { buildCleanPdfBytes } from '@docscanner/shared';
import { ProtectedDocumentGate } from '@/components/app/protected-doc-gate';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Input, SegmentedToggle, Toast } from '@/components/ui';

/** S29: Web Document Viewer, OCR Side Panel, Collaboration Comments & Link Share. */
export default function WebDocumentViewerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { snapshot, store } = useDocScanner();
  const doc = store.getDocument(id);
  const pages = store.getPagesForDocument(id);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [sideTab, setSideTab] = useState<'ocr' | 'comments'>('ocr');
  const [commentText, setCommentText] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  if (!doc) {
    return (
      <main className="p-8">
        <p className="text-sm text-text-muted">Document not found.</p>
        <Link href="/dashboard" className="text-sm text-accent-text underline">Return to Web Dashboard</Link>
      </main>
    );
  }

  const activePage = pages[selectedIdx];
  const ocr = activePage ? store.getOcrForPage(activePage.id) : undefined;
  const docComments = snapshot.comments.filter((c) => c.document_id === doc.id);

  const handleDownloadPdf = () => {
    const bytes = buildCleanPdfBytes(
      pages.map((p, idx) => ({
        title: `${doc.title} · Page ${idx + 1}`,
        lines: (store.getOcrForPage(p.id)?.raw_text ?? 'Web viewer export').split('\n'),
      })),
      doc.pdf_settings,
      doc.title,
    );
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    setToastMsg('Downloaded clean PDF.');
  };

  return (
    <ProtectedDocumentGate doc={doc}>
    <div className="min-h-screen flex flex-col bg-bg text-text">
      <header className="h-header border-b border-border px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Dashboard
          </Link>
          <h1 className="text-sm sm:text-base font-bold truncate">{doc.title}</h1>
          <Badge tone="neutral">{pages.length} pages</Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" leftIcon={<PenTool className="h-3.5 w-3.5" />} onClick={() => router.push(`/app/docs/${doc.id}/sign`)}>
            Sign
          </Button>
          <Button size="sm" variant="secondary" leftIcon={<Link2 className="h-3.5 w-3.5" />} onClick={() => router.push(`/app/share/${doc.id}`)}>
            Share Link
          </Button>
          <Button size="sm" variant="primary" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={handleDownloadPdf}>
            Download PDF
          </Button>
        </div>
      </header>

      {toastMsg && (
        <div className="px-6 pt-3">
          <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />
        </div>
      )}

      <main className="flex-1 grid lg:grid-cols-12">
        {/* Thumbnail Rail */}
        <aside aria-label="Page thumbnails" className="lg:col-span-2 border-b lg:border-b-0 lg:border-r border-border bg-surface p-3 flex lg:flex-col gap-2 overflow-auto">
          {pages.map((pg, idx) => (
            <button
              key={pg.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={
                idx === selectedIdx
                  ? 'rounded-md border-2 border-accent bg-bg p-1.5 text-xs font-semibold text-accent-text shrink-0'
                  : 'rounded-md border border-border bg-bg p-1.5 text-xs text-text-muted shrink-0'
              }
            >
              <img src={pg.image_data_url} alt={`Thumbnail ${idx + 1}`} className="h-24 w-20 object-contain mx-auto" />
              <span className="block text-center mt-1">P{idx + 1}</span>
            </button>
          ))}
        </aside>

        {/* Center Page Canvas */}
        <div className="lg:col-span-6 bg-surface/50 p-6 flex items-center justify-center">
          {activePage && (
            <img
              src={activePage.image_data_url}
              alt={`${doc.title} page ${selectedIdx + 1}`}
              className="max-h-[640px] w-auto rounded-sm border border-border bg-bg shadow-pop"
            />
          )}
        </div>

        {/* OCR & Comments Panel */}
        <aside aria-label="OCR and comments panel" className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-border bg-bg p-4 flex flex-col gap-4">
          <SegmentedToggle
            variant="underline"
            value={sideTab}
            onChange={setSideTab}
            options={[
              { value: 'ocr', label: 'OCR Text' },
              { value: 'comments', label: `Comments (${docComments.length})` },
            ]}
          />

          {sideTab === 'ocr' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-text flex items-center gap-1.5">
                  <ScanText className="h-4 w-4 text-accent-text" aria-hidden="true" />
                  Extracted Text
                </span>
                <Button size="sm" variant="secondary" onClick={() => router.push(`/app/docs/${doc.id}/ocr`)}>
                  Edit & Export Word
                </Button>
              </div>
              <pre className="whitespace-pre-wrap rounded-md border border-border bg-surface p-3 text-xs text-text leading-relaxed">
                {ocr?.raw_text ?? 'No OCR generated yet for this page.'}
              </pre>
            </div>
          ) : (
            <div className="flex-1 flex flex-col gap-3">
              <div className="space-y-2 flex-1 overflow-y-auto">
                {docComments.map((c) => (
                  <div key={c.id} className="rounded-md border border-border bg-surface p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-text flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                        {c.author_name}
                      </span>
                      <span className="text-text-muted">{c.created_at.slice(0, 10)}</span>
                    </div>
                    <p className="text-text">{c.body}</p>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!commentText.trim()) return;
                  store.addComment(doc.id, commentText, activePage?.id ?? null);
                  setCommentText('');
                }}
                className="flex gap-2"
              >
                <Input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add review comment..."
                  aria-label="Add review comment"
                />
                <Button type="submit" size="md">Post</Button>
              </form>
            </div>
          )}
        </aside>
      </main>
    </div>
    </ProtectedDocumentGate>
  );
}
