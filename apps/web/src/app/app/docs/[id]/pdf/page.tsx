'use client';

import React, { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Lock, Printer, ShieldCheck } from 'lucide-react';
import { type Orientation, type PageSize } from '@docscanner/shared';
import { AppShell } from '@/components/app/app-shell';
import { markDocumentUnlockedInSession, ProtectedDocumentGate } from '@/components/app/protected-doc-gate';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Modal, PasswordField, Toast } from '@/components/ui';

/** S22: Watermark-Free HD PDF Preview, Compression, Ghostscript Encryption & Download. */
export default function PdfPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { store } = useDocScanner();
  const doc = store.getDocument(id);
  const pages = store.getPagesForDocument(id);

  const [pageSize, setPageSize] = useState<PageSize>(doc?.pdf_settings.page_size ?? 'A4');
  const [orientation, setOrientation] = useState<Orientation>(doc?.pdf_settings.orientation ?? 'portrait');
  const [marginMm, setMarginMm] = useState(doc?.pdf_settings.margin_mm ?? 10);
  const [pageNumbers, setPageNumbers] = useState(doc?.pdf_settings.show_page_numbers ?? true);
  const [compressPreset, setCompressPreset] = useState<'hd' | 'balanced' | 'compact'>('hd');
  const [pwdOpen, setPwdOpen] = useState(false);
  const [pwd1, setPwd1] = useState('');
  const [pwd2, setPwd2] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  if (!doc) {
    return (
      <AppShell title="PDF Preview" onBack={() => router.push('/app')}>
        <p className="text-sm text-text-muted">Document not found.</p>
      </AppShell>
    );
  }

  const handleSaveSettings = () => {
    store.updateDocument(doc.id, {
      pdf_settings: { page_size: pageSize, orientation, margin_mm: marginMm, show_page_numbers: pageNumbers },
    });
    setToastMsg('PDF page settings saved.');
  };

  const handleSetPassword = () => {
    if (pwd1.length < 4) {
      setPwdError('Password must be at least 4 characters.');
      return;
    }
    if (pwd1 !== pwd2) {
      setPwdError('Passwords do not match.');
      return;
    }
    markDocumentUnlockedInSession(doc.id);
    store.updateDocument(doc.id, { is_password_protected: true, pdf_password: pwd1 });
    setPwdError(null);
    setPwdOpen(false);
    setToastMsg('PDF access password enabled (128-bit encrypted export).');
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const pdfInputs = pages.map((pg, idx) => {
        const ocr = store.getOcrForPage(pg.id);
        return {
          title: `${doc.title} — Page ${idx + 1}`,
          lines: ocr
            ? ocr.raw_text.split('\n')
            : [`Filter: ${pg.filter_mode} | ${pg.width_px}x${pg.height_px}px`, 'Exported watermark-free by DocScanner Suite.'],
        };
      });

      const res = await fetch('/api/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: doc.title,
          pages: pdfInputs,
          pdf_settings: { page_size: pageSize, orientation, margin_mm: marginMm, show_page_numbers: pageNumbers },
          compress_preset: compressPreset,
          password: doc.is_password_protected ? doc.pdf_password : undefined,
        }),
      });
      if (!res.ok) throw new Error('PDF export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      setToastMsg(`Downloaded watermark-free ${pageSize} PDF (${(blob.size / 1024).toFixed(1)} KB).`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <ProtectedDocumentGate doc={doc}>
    <AppShell title="PDF Preview & Properties" onBack={() => router.push(`/app/docs/${doc.id}`)}>
      <div className="space-y-5 max-w-4xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="success">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Zero Watermarks · Full HD
            </Badge>
            <Badge tone="neutral">{pages.length} page(s)</Badge>
            {doc.is_password_protected && <Badge tone="warning">Password Protected</Badge>}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" leftIcon={<Lock className="h-4 w-4" />} onClick={() => setPwdOpen(true)}>
              PDF Password
            </Button>
            <Button variant="secondary" size="sm" leftIcon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
              Print
            </Button>
            <Button variant="primary" size="sm" loading={downloading} leftIcon={<Download className="h-4 w-4" />} onClick={handleDownloadPdf}>
              Download PDF
            </Button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div
            tabIndex={0}
            role="region"
            aria-label="PDF page preview scroll area"
            className="lg:col-span-2 rounded-lg border border-border bg-surface p-5 space-y-4 max-h-[540px] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {pages.map((pg, idx) => (
              <div key={pg.id} className="mx-auto max-w-md rounded-sm border border-border bg-bg p-4 shadow-card space-y-2">
                <img src={pg.image_data_url} alt={`PDF preview page ${idx + 1}`} className="w-full h-auto" />
                {pageNumbers && (
                  <p className="text-center text-xs text-text-muted">
                    Page {idx + 1} of {pages.length}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-border bg-surface p-4 space-y-4">
            <h2 className="text-sm font-semibold text-text">PDF Settings</h2>
            <label className="block text-xs space-y-1">
              <span className="font-medium text-text">Page Size</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as PageSize)}
                className="w-full h-9 rounded-md border border-border-input bg-bg px-2.5 text-sm text-text"
              >
                {(['A4', 'Letter', 'Legal', 'A3', 'A5'] as const).map((sz) => (
                  <option key={sz} value={sz}>{sz}</option>
                ))}
              </select>
            </label>

            <label className="block text-xs space-y-1">
              <span className="font-medium text-text">Orientation</span>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as Orientation)}
                className="w-full h-9 rounded-md border border-border-input bg-bg px-2.5 text-sm text-text"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>

            <label className="block text-xs space-y-1">
              <span className="font-medium text-text">Quality / Reduce Size</span>
              <select
                value={compressPreset}
                onChange={(e) => setCompressPreset(e.target.value as 'hd' | 'balanced' | 'compact')}
                className="w-full h-9 rounded-md border border-border-input bg-bg px-2.5 text-sm text-text"
              >
                <option value="hd">Full HD (Original Sharpness)</option>
                <option value="balanced">Balanced (Medium Size)</option>
                <option value="compact">Compact (Smallest Email Size)</option>
              </select>
            </label>

            <label className="block text-xs space-y-1">
              <span className="font-medium text-text">Margins ({marginMm} mm)</span>
              <input
                type="range"
                min={0}
                max={25}
                value={marginMm}
                onChange={(e) => setMarginMm(Number(e.target.value))}
                className="w-full accent-accent"
              />
            </label>

            <label className="flex items-center gap-2 text-xs text-text cursor-pointer">
              <input type="checkbox" checked={pageNumbers} onChange={(e) => setPageNumbers(e.target.checked)} />
              Show PDF Page Numbers
            </label>

            <Button variant="secondary" className="w-full" onClick={handleSaveSettings}>
              Save PDF Properties
            </Button>
          </div>
        </div>
      </div>

      <Modal
        open={pwdOpen}
        onClose={() => setPwdOpen(false)}
        title="Set PDF Access Password"
        description="Require this password before opening the downloaded PDF."
        footer={
          <>
            <Button variant="ghost" onClick={() => setPwdOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSetPassword}>OK</Button>
          </>
        }
      >
        <div className="space-y-3">
          <PasswordField label="Enter New Password" value={pwd1} onChange={(e) => setPwd1(e.target.value)} />
          <PasswordField label="Re-enter Password" value={pwd2} onChange={(e) => setPwd2(e.target.value)} error={pwdError ?? undefined} />
        </div>
      </Modal>
    </AppShell>
    </ProtectedDocumentGate>
  );
}
