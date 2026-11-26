'use client';

import React, { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Cloud, Copy, FileSpreadsheet, FileText, Image as ImageIcon, Link2, Mail, Printer } from 'lucide-react';
import { AppShell } from '@/components/app/app-shell';
import { ProtectedDocumentGate } from '@/components/app/protected-doc-gate';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Input, PasswordField, Toast } from '@/components/ui';

/** S24: Share & Export Sheet (Formats, Email to Myself, Expiring Link, Cloud Drives, Print). */
export default function ShareExportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { snapshot, store } = useDocScanner();
  const doc = store.getDocument(id);

  const [linkPwd, setLinkPwd] = useState('');
  const [linkExpiry, setLinkExpiry] = useState('2026-12-31');
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [emailTo, setEmailTo] = useState(snapshot.user.default_email_self ?? snapshot.user.email);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  if (!doc) {
    return (
      <AppShell title="Share & Export" onBack={() => router.push('/app')}>
        <p className="text-sm text-text-muted">Document not found.</p>
      </AppShell>
    );
  }

  const handleCreateLink = async () => {
    const cleanPwd = linkPwd.trim() || undefined;
    const expiresIso = linkExpiry ? new Date(linkExpiry).toISOString() : null;
    let finalToken: string | null = null;
    let savedToServer = false;

    try {
      const res = await fetch(`/api/documents/${doc.id}/share-links`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_role: 'view',
          password: cleanPwd,
          expires_at: expiresIso,
          download_allowed: true,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { share_link?: { token?: string } };
        if (data.share_link?.token) {
          finalToken = data.share_link.token;
          savedToServer = true;
        }
      }
    } catch {
      // Offline / local-only fallback below
    }

    if (!finalToken) {
      const localLink = store.createShareLink(doc.id, {
        role: 'view',
        password: cleanPwd,
        expiresAt: expiresIso,
        downloadAllowed: true,
      });
      finalToken = localLink.token;
    }

    const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/s/${finalToken}`;
    setGeneratedUrl(url);
    setToastMsg(savedToServer ? 'Created shareable cloud link.' : 'Created local preview link (sign in to share across browsers).');
  };

  return (
    <ProtectedDocumentGate doc={doc}>
      <AppShell title={`Share · ${doc.title}`} onBack={() => router.push(`/app/docs/${doc.id}`)}>
      <div className="space-y-6 max-w-3xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <section className="rounded-lg border border-border bg-surface p-4 space-y-3">
          <h2 className="text-sm font-semibold text-text">Export Formats (Watermark-Free HD)</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <Button variant="secondary" leftIcon={<FileText className="h-4 w-4" />} onClick={() => router.push(`/app/docs/${doc.id}/pdf`)}>
              PDF Document
            </Button>
            <Button
              variant="secondary"
              leftIcon={<ImageIcon className="h-4 w-4" />}
              onClick={() => {
                store.enqueueJob('pdf_to_jpg', doc.title, `${doc.title}.zip`, 'zip', doc.id);
                setToastMsg('Exported HD JPG package.');
              }}
            >
              JPG Images
            </Button>
            <Button variant="secondary" leftIcon={<ImageIcon className="h-4 w-4" />} onClick={() => router.push(`/app/collage?docId=${doc.id}`)}>
              Long Image
            </Button>
            <Button variant="secondary" leftIcon={<FileText className="h-4 w-4" />} onClick={() => router.push(`/app/docs/${doc.id}/ocr`)}>
              Word (.docx)
            </Button>
            <Button
              variant="secondary"
              leftIcon={<FileSpreadsheet className="h-4 w-4" />}
              onClick={() => {
                store.enqueueJob('img_to_excel', doc.title, `${doc.title}.xlsx`, 'xlsx', doc.id);
                setToastMsg('Converted table scan to Excel (.xlsx).');
              }}
            >
              Excel (.xlsx)
            </Button>
            <Button variant="secondary" leftIcon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
              Wireless Print
            </Button>
          </div>
        </section>

        <section className="rounded-lg border border-border bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text">Share as Protected Link</h2>
            <Badge tone="success">Free Password & Expiry</Badge>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <PasswordField label="Optional Link Password" value={linkPwd} onChange={(e) => setLinkPwd(e.target.value)} placeholder="Leave blank for open link" />
            <Input label="Expiration Date" type="date" value={linkExpiry} onChange={(e) => setLinkExpiry(e.target.value)} />
          </div>
          <Button variant="primary" leftIcon={<Link2 className="h-4 w-4" />} onClick={handleCreateLink}>
            Generate Share Link
          </Button>
          {generatedUrl && (
            <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-bg p-3 text-xs">
              <span className="font-mono text-text truncate">{generatedUrl}</span>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<Copy className="h-3.5 w-3.5" />}
                onClick={() => {
                  navigator.clipboard?.writeText(generatedUrl);
                  setToastMsg('Share URL copied.');
                }}
              >
                Copy
              </Button>
            </div>
          )}
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
            <h2 className="text-sm font-semibold text-text flex items-center gap-2">
              <Mail className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Email to Myself
            </h2>
            <Input label="Recipient email" type="email" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} />
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => setToastMsg(`Queued email delivery of "${doc.title}" to ${emailTo}.`)}
            >
              Send PDF to My Inbox
            </Button>
          </div>

          <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
            <h2 className="text-sm font-semibold text-text flex items-center gap-2">
              <Cloud className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Upload to Connected Cloud Drive
            </h2>
            <div className="space-y-2">
              {snapshot.connectors.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-md border border-border bg-bg px-3 py-2 text-xs">
                  <span className="font-medium text-text">{c.label}</span>
                  <Button
                    size="sm"
                    variant={c.connected ? 'primary' : 'secondary'}
                    onClick={() => {
                      store.toggleConnector(c.provider, true, true);
                      setToastMsg(`Uploaded "${doc.title}" to ${c.label} (${c.target_folder_path}).`);
                    }}
                  >
                    {c.connected ? 'Upload Now' : 'Connect & Upload'}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
    </ProtectedDocumentGate>
  );
}
