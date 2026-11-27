import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui';

/** Privacy Policy documenting self-hosted storage and every external data processor. */
export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10 space-y-6 text-text">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Home
      </Link>

      <div className="space-y-2">
        <Badge tone="success">Clean-Room Self-Hosted Architecture</Badge>
        <h1 className="text-xl font-bold flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-accent-text" aria-hidden="true" />
          Privacy Policy & Data Processors
        </h1>
        <p className="text-sm text-text-muted">
          ReamVault stores your scans, PDFs, OCR text, and signatures in your own database and storage bucket — with zero ad networks, zero tracking SDKs, and zero telemetry.
        </p>
      </div>

      <section className="rounded-lg border border-border bg-surface p-5 space-y-3 text-sm">
        <h2 className="font-semibold">Sub-Processors & Infrastructure</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-text-muted">
          <li><strong className="text-text">Database & Auth Host:</strong> PostgreSQL (Supabase or self-hosted Postgres) storing user accounts, folders, metadata, OCR text, and audit timestamps.</li>
          <li><strong className="text-text">Object Storage:</strong> Cloudflare R2 or AWS S3 (separate storage bucket/origin) storing uploaded scans, PDFs, signatures, and conversion outputs.</li>
          <li><strong className="text-text">Document Worker:</strong> Fly.io or self-hosted container running Tesseract, Pillow, Ghostscript, and LibreOffice for format conversion.</li>
          <li><strong className="text-text">Transactional Email:</strong> Resend (configured with your own verified domain) for verification emails, password resets, collaborator invites, and Email-to-Myself.</li>
          <li><strong className="text-text">Optional User-Authorized Cloud Drives:</strong> Google Drive, Dropbox, Microsoft OneDrive, Box, and Evernote (only when explicitly connected via OAuth by the user).</li>
          <li><strong className="text-text">Optional BYOK AI Providers:</strong> OpenAI, Google Gemini, or DeepL (only when configured with user-owned keys for Ask AI, Solver AI, or layout translation).</li>
          <li><strong className="text-text">Payments:</strong> None (no payment processor; all features are free).</li>
        </ul>
      </section>

      <section className="rounded-lg border border-border bg-surface p-5 space-y-2 text-sm">
        <h2 className="font-semibold">Essential Cookie & Account Deletion</h2>
        <p className="text-text-muted">
          ReamVault sets only one strictly necessary HttpOnly authentication cookie (<code className="font-mono text-xs text-text">reamvault_session</code>) when you sign in, with zero non-essential advertising or analytics cookies. Deleting your account from <Link href="/app/me" className="text-accent-text underline">Me & Settings</Link> immediately cascades deletion across all database records, revokes active sessions, and deletes stored files. Anonymous files uploaded to browser PDF tools are purged automatically within 24 hours. See also our <Link href="/terms" className="text-accent-text underline">Terms of Service</Link>.
        </p>
      </section>
    </main>
  );
}
