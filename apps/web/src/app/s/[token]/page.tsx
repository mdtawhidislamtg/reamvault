'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Lock, ShieldAlert } from 'lucide-react';
import { buildCleanPdfBytes, type PdfSettings } from '@docscanner/shared';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, EmptyState, PasswordField } from '@/components/ui';

interface SharedDocView {
  id: string;
  title: string;
  pdf_settings?: PdfSettings;
}

interface SharedPageView {
  id: string;
  image_data_url: string;
}

/** Public Share-Link Viewer supporting backend share_links, access password, and expiration validation (F09). */
export default function PublicShareLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { snapshot, store } = useDocScanner();
  const localLink = snapshot.shareLinks.find((l) => l.token === token);
  const localDoc = localLink ? store.getDocument(localLink.document_id) : undefined;
  const localPages = localDoc ? store.getPagesForDocument(localDoc.id) : [];

  const [checking, setChecking] = useState(true);
  const [serverState, setServerState] = useState<'none' | 'locked' | 'open' | 'expired' | 'revoked'>('none');
  const [serverDoc, setServerDoc] = useState<SharedDocView | null>(null);
  const [serverPages, setServerPages] = useState<SharedPageView[]>([]);
  const [serverRole, setServerRole] = useState<string>('view');
  const [serverDownloadAllowed, setServerDownloadAllowed] = useState<boolean>(true);
  const [pwd, setPwd] = useState('');
  const [localUnlocked, setLocalUnlocked] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/s/${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!active) return;
        if (res.status === 410) {
          setServerState('expired');
          return;
        }
        if (res.status === 404) {
          setServerState('none');
          return;
        }
        if (!res.ok) {
          setServerState('revoked');
          return;
        }
        const data = (await res.json()) as {
          requires_password?: boolean;
          access_role?: string;
          download_allowed?: boolean;
          document?: SharedDocView & { pdf_settings_json?: string };
          pages?: SharedPageView[];
        };
        setServerRole(data.access_role ?? 'view');
        setServerDownloadAllowed(data.download_allowed ?? true);
        if (data.requires_password) {
          setServerState('locked');
        } else if (data.document) {
          const parsedSettings = data.document.pdf_settings_json
            ? (JSON.parse(data.document.pdf_settings_json) as PdfSettings)
            : data.document.pdf_settings;
          setServerDoc({ ...data.document, pdf_settings: parsedSettings });
          setServerPages(data.pages ?? []);
          setServerState('open');
        }
      })
      .catch(() => {
        if (active) setServerState('none');
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    setLocalUnlocked(!localLink?.password);
  }, [localLink?.password]);

  if (checking && serverState === 'none') {
    return (
      <main className="min-h-screen bg-surface flex flex-col items-center justify-center p-4">
        <h1 className="sr-only">Shared Document Viewer</h1>
        <p className="text-sm text-text-muted">Loading shared document...</p>
      </main>
    );
  }

  const localExpired = Boolean(localLink?.expires_at && new Date(localLink.expires_at).getTime() < Date.now());
  const useServer = serverState !== 'none';

  const isExpired = useServer ? serverState === 'expired' : localExpired;
  const isUnavailable = useServer
    ? serverState === 'revoked'
    : !localLink || localLink.is_revoked || !localDoc;

  if (isExpired || isUnavailable) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center p-4">
        <h1 className="sr-only">{isExpired ? 'Share link expired' : 'Share link unavailable'}</h1>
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

  const locked = useServer ? serverState === 'locked' : !localUnlocked;

  const handleUnlock = async () => {
    if (!useServer) {
      if (pwd === localLink?.password) {
        setLocalUnlocked(true);
        setError(null);
      } else {
        setError('Incorrect link password.');
      }
      return;
    }

    setVerifying(true);
    setError(null);
    try {
      const res = await fetch(`/api/s/${encodeURIComponent(token)}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pwd }),
      });
      if (res.status === 410) {
        setServerState('expired');
        return;
      }
      if (!res.ok) {
        setError('Incorrect link password.');
        return;
      }
      const data = (await res.json()) as {
        document?: SharedDocView & { pdf_settings_json?: string };
        pages?: SharedPageView[];
        access_role?: string;
        download_allowed?: boolean;
      };
      if (data.document) {
        const parsedSettings = data.document.pdf_settings_json
          ? (JSON.parse(data.document.pdf_settings_json) as PdfSettings)
          : data.document.pdf_settings;
        setServerDoc({ ...data.document, pdf_settings: parsedSettings });
        setServerPages(data.pages ?? []);
        setServerRole(data.access_role ?? 'view');
        setServerDownloadAllowed(data.download_allowed ?? true);
        setServerState('open');
      }
    } finally {
      setVerifying(false);
    }
  };

  if (locked) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="w-full max-w-sm rounded-lg border border-border bg-surface-elevated p-6 shadow-pop space-y-4">
          <div className="flex items-center gap-2 text-text">
            <Lock className="h-5 w-5 text-accent-text" aria-hidden="true" />
            <h1 className="text-base font-bold">Password-Protected Document</h1>
          </div>
          <PasswordField label="Enter Link Password" value={pwd} onChange={(e) => setPwd(e.target.value)} error={error ?? undefined} />
          <Button variant="primary" className="w-full" loading={verifying} onClick={handleUnlock}>
            View Document
          </Button>
        </div>
      </main>
    );
  }

  const doc = useServer ? serverDoc! : localDoc!;
  const pages = useServer ? serverPages : localPages;
  const roleLabel = useServer ? serverRole : localLink!.access_role;
  const downloadAllowed = useServer ? serverDownloadAllowed : localLink!.download_allowed;

  const handleDownload = () => {
    const settings: PdfSettings = doc.pdf_settings ?? {
      page_size: 'A4',
      orientation: 'portrait',
      margin_mm: 10,
      show_page_numbers: true,
    };
    const bytes = buildCleanPdfBytes(
      pages.map((_, i) => ({ title: `${doc.title} · Page ${i + 1}`, lines: ['Shared via DocScanner Suite'] })),
      settings,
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
          <Badge tone="accent">Shared View · {roleLabel}</Badge>
          <h1 className="mt-1 text-base font-bold text-text">{doc.title}</h1>
        </div>
        <div className="flex gap-2">
          {downloadAllowed && (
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
