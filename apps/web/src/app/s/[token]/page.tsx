'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { Download, Lock, ShieldAlert } from 'lucide-react';
import { buildCleanPdfBytes } from '@docscanner/shared';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, EmptyState, PasswordField } from '@/components/ui';

/** Public Share-Link Viewer supporting access password and expiration validation (F09). */
export default function PublicShareLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { snapshot, store } = useDocScanner();
  const link = snapshot.shareLinks.find((l) => l.token === token);
  const doc = link ? store.getDocument(link.document_id) : undefined;
  const pages = doc ? store.getPagesForDocument(doc.id) : [];

  const [pwd, setPwd] = useState('');
  const [unlocked, setUnlocked] = useState(!link?.password);
  const [error, setError] = useState<string | null>(null);

  const isExpired = Boolean(link?.expires_at && new Date(link.expires_at).getTime() < Date.now());

  if (!link || link.is_revoked || !doc || isExpired) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <EmptyState
            icon={<ShieldAlert className="h-5 w-5" aria-hidden="true" />}
            title={isExpired ? 'Share link expired' : 'Share link unavailable'}
            description="This document link has expired or was revoked by its owner."
            actionLabel="Go to DocScanner Home"
            onAction={() => { window.location.href = '/'; }}
          />
        </div>
      </main>
    );
  }

  if (!unlocked) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-lg border border-border bg-surface-elevated p-6 shadow-pop space-y-4">
          <div className="flex items-center gap-2 text-text">
            <Lock className="h-5 w-5 text-accent-text" aria-hidden="true" />
            <h1 className="text-base font-bold">Password-Protected Document</h1>
          </div>
          <PasswordField label="Enter Link Password" value={pwd} onChange={(e) => setPwd(e.target.value)} error={error ?? undefined} />
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              if (pwd === link.password) {
                setUnlocked(true);
                setError(null);
              } else {
                setError('Incorrect link password.');
              }
            }}
          >
            View Document
          </Button>
        </div>
      </main>
    );
  }

  const handleDownload = () => {
    const bytes = buildCleanPdfBytes(
      pages.map((p, i) => ({ title: `${doc.title} · Page ${i + 1}`, lines: ['Shared via DocScanner Suite'] })),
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
  };

  return (
    <main className="min-h-screen bg-surface p-4 sm:p-8 space-y-6">
      <div className="mx-auto max-w-3xl flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-bg p-4 shadow-card">
        <div>
          <Badge tone="accent">Shared View · {link.access_role}</Badge>
          <h1 className="mt-1 text-base font-bold text-text">{doc.title}</h1>
        </div>
        <div className="flex gap-2">
          {link.download_allowed && (
            <Button variant="primary" size="sm" leftIcon={<Download className="h-4 w-4" />} onClick={handleDownload}>
              Download PDF
            </Button>
          )}
          <Link href="/">
            <Button variant="ghost" size="sm">DocScanner</Button>
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-3xl space-y-4">
        {pages.map((pg, idx) => (
          <div key={pg.id} className="rounded-md border border-border bg-bg p-4 shadow-card">
            <img src={pg.image_data_url} alt={`Shared page ${idx + 1}`} className="mx-auto max-h-[520px] w-auto" />
          </div>
        ))}
      </div>
    </main>
  );
}
