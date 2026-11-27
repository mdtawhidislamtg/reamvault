import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui';

/** Terms of Service for ReamVault clean-room self-hosted and local-first deployment. */
export default function TermsOfServicePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10 space-y-6 text-text">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Home
      </Link>

      <div className="space-y-2">
        <Badge tone="accent">100% Free Software · Your Data Ownership</Badge>
        <h1 className="text-xl font-bold flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-accent-text" aria-hidden="true" />
          Terms of Service
        </h1>
        <p className="text-sm text-text-muted">
          ReamVault is provided free of advertisements, watermarks, usage quotas, and subscription lock-in. By using the hosted or self-hosted workspace, you retain full ownership and responsibility for the documents you process.
        </p>
      </div>

      <section className="rounded-lg border border-border bg-surface p-5 space-y-2 text-sm">
        <h2 className="font-semibold">Your Files & Acceptable Use</h2>
        <p className="text-text-muted">
          You keep all intellectual property and ownership rights to images, PDFs, OCR transcripts, and signatures stored in your vault. Do not upload unlawful content or abuse shared-link endpoints.
        </p>
      </section>

      <section className="rounded-lg border border-border bg-surface p-5 space-y-2 text-sm">
        <h2 className="font-semibold">AI, OCR & Document Check Disclaimers</h2>
        <p className="text-text-muted">
          OCR recognition, receipt field parsing, math formula output, and JPEG tamper-risk analysis are automated assistive utilities and are not substitutes for human review, certified translation, accounting audits, or legal forensic evidence.
        </p>
      </section>

      <section className="rounded-lg border border-border bg-surface p-5 space-y-2 text-sm">
        <h2 className="font-semibold">Cookies, Account Deletion & Privacy</h2>
        <p className="text-text-muted">
          Signed-in sessions use a single essential HttpOnly session cookie (<code className="font-mono text-xs text-text">reamvault_session</code>) with zero advertising or non-essential tracking cookies. You may delete your account and all uploaded files permanently at any time from{' '}
          <Link href="/app/me" className="text-accent-text underline">Me & Settings</Link>. See our{' '}
          <Link href="/privacy" className="text-accent-text underline">Privacy Policy</Link> for the full sub-processor list.
        </p>
      </section>
    </main>
  );
}
