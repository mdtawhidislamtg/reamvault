'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  FileCheck,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Lock,
  Merge,
  PenTool,
  RotateCw,
  ScanText,
  Scissors,
  ShieldCheck,
  Smartphone,
  Stamp,
  Trash2,
} from 'lucide-react';
import { Badge, Button } from '@/components/ui';

const WEB_TOOLS = [
  { slug: 'merge-pdf', title: 'Merge PDF', desc: 'Combine multiple PDFs in custom reading order.', icon: Merge },
  { slug: 'split-pdf', title: 'Split PDF', desc: 'Divide large PDFs by page ranges or single pages.', icon: Scissors },
  { slug: 'extract-pdf-pages', title: 'Extract PDF Pages', desc: 'Pull specific pages into a clean new PDF.', icon: FilePlus2 },
  { slug: 'rotate-pdf', title: 'Rotate PDF Pages', desc: 'Fix sideways scans individually or in bulk.', icon: RotateCw },
  { slug: 'delete-pdf-pages', title: 'Delete PDF Pages', desc: 'Remove blank or unwanted pages cleanly.', icon: Trash2 },
  { slug: 'compress-pdf', title: 'Compress PDF', desc: 'Shrink file sizes while keeping text sharp.', icon: FileCheck },
  { slug: 'pdf-to-word', title: 'PDF to Word', desc: 'Convert PDFs into editable .docx files.', icon: FileText },
  { slug: 'pdf-to-excel', title: 'PDF to Excel', desc: 'Extract structured tables into .xlsx spreadsheets.', icon: FileSpreadsheet },
  { slug: 'image-to-text', title: 'Image to Text (OCR)', desc: 'Extract searchable text across 41 local languages.', icon: ScanText },
  { slug: 'sign-pdf', title: 'Sign PDF', desc: 'Draw, scan, or upload unlimited e-signatures.', icon: PenTool },
  { slug: 'add-watermark-to-pdf', title: 'Add Watermark', desc: 'Apply custom text or anti-theft tiled watermarks.', icon: Stamp },
  { slug: 'protect-pdf', title: 'Protect PDF', desc: 'Lock confidential PDFs with an access password.', icon: Lock },
];

const CORE_FIXES = [
  {
    title: 'Zero Pre-Save Interruptions',
    desc: 'Scan exams, receipts, and multi-page folders without watching video ads or hitting five-file paywalls.',
  },
  {
    title: 'Offline 41-Language OCR + Optional BYOK',
    desc: 'Extract and search text locally with 41 installed Tesseract packs; connect your own AI keys only when needed.',
  },
  {
    title: 'Desktop & Mobile Together',
    desc: 'Batch-import images or PDFs from Windows, macOS, Linux, or phone capture into the same workspace.',
  },
  {
    title: 'Self-Custody & Session Control',
    desc: 'Revoke active device sessions individually, recover files in Trash with no 7-day cap, or delete everything cleanly.',
  },
];

const PRICING_TIERS = [
  {
    name: 'Personal Local Vault',
    audience: 'Students, travelers & offline-first users',
    price: '$0 forever',
    featured: true,
    items: [
      'No account or credit card required',
      'Unlimited unbranded HD PDF exports',
      '41-language local Tesseract OCR & signatures',
      'PIN App Lock & private folders on device',
    ],
  },
  {
    name: 'Self-Hosted Sync & Portal',
    audience: 'Phone-to-PC workers & researchers',
    price: '$0 open software',
    featured: false,
    items: [
      'SQLite / PostgreSQL + local or S3 storage',
      '18 browser PDF & OpenXML (.docx/.xlsx/.pptx) tools',
      'Password-protected expiring share links',
      'Per-device session list & instant revocation',
    ],
  },
  {
    name: 'BYOK AI & Hosted Teams',
    audience: 'Teams wanting cloud LLM or managed infra',
    price: 'Direct cost only',
    featured: false,
    items: [
      'Bring your own OpenAI, Gemini, or DeepL API keys',
      'Shared folders with Viewer / Commenter / Editor roles',
      'Full account & data export/purge anytime',
      'Zero ReamVault software markup or seat traps',
    ],
  },
];

const FAQS = [
  {
    q: 'Can I import existing scans, photos, and PDFs from other scanner apps?',
    a: 'Yes. Open Mobile Import (/app/import) or any browser tool below to import existing JPG, PNG, WebP, PDF, DOCX, XLSX, or PPTX files up to 100 MB (40 MB for Office files) and re-export clean unbranded PDFs.',
  },
  {
    q: 'Do exported PDFs include watermarks or logo corners?',
    a: 'Never. Every PDF generated from capture, PDF preview, share links, or online tools exports unbranded unless you deliberately add your own confidentiality stamp in Markup.',
  },
  {
    q: 'What still works when I am offline?',
    a: 'Page capture fallback, corner cropping, all 9 scan enhancement filters, local 41-language Tesseract OCR, canvas e-signatures, blackout redactions, and client PDF export continue running locally.',
  },
  {
    q: 'Are there trial traps or surprise auto-renewals?',
    a: 'No. Every scanning, OCR, PDF, and self-hosted sync feature runs free without payment processors, point quotas, or upgrade nag modals.',
  },
];

/** S26: Public ReamVault Web Landing & Online PDF Tools Directory. */
export default function WebLandingPage() {
  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      <header className="border-b border-border bg-bg sticky top-0 z-20">
        <div className="mx-auto flex h-header max-w-content items-center justify-between px-4 sm:px-6">
          <Link href="/" className="text-base font-bold text-text flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-accent-text" aria-hidden="true" />
            <span>ReamVault</span>
          </Link>
          <nav aria-label="Public navigation" className="flex items-center gap-2 sm:gap-3">
            <Link href="/app" className="text-sm font-medium text-text-muted hover:text-text px-2 py-1">
              Mobile Scanner
            </Link>
            <Link href="/dashboard" className="text-sm font-medium text-text-muted hover:text-text px-2 py-1 hidden sm:inline">
              Web Dashboard
            </Link>
            <Link href="/login">
              <Button variant="secondary" size="sm">Sign In</Button>
            </Link>
            <Link href="/app/capture">
              <Button variant="primary" size="sm" leftIcon={<Camera className="h-4 w-4" />}>
                Start Scanning
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. Hero */}
        <section className="border-b border-border bg-surface py-12 sm:py-16">
          <div className="mx-auto max-w-content px-4 sm:px-6 grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <Badge tone="success">Zero Ads · Zero Watermarks · Local-First Vault</Badge>
              <h1 className="max-w-2xl text-xl sm:text-display font-bold text-text tracking-tight">
                Keep crisp scans, searchable text, and private PDFs in your own vault.
              </h1>
              <p className="max-w-xl text-base text-text-muted">
                Turn paper sheets into unbranded PDFs, extract text in 41 languages, sign, and lock files offline or on your own server — permanently ad-free.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/app">
                  <Button size="lg" variant="primary" leftIcon={<Camera className="h-5 w-5" />}>
                    Open ReamVault Workspace
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button size="lg" variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Open Web Dashboard
                  </Button>
                </Link>
                <a
                  href="/downloads/ReamVault-latest.apk"
                  download
                  className="inline-flex h-11 items-center gap-2 rounded-md border border-border bg-bg px-4 text-sm font-semibold text-accent-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                  Download Android APK
                </a>
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                  Unbranded HD exports
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                  Offline 41-language OCR
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                  128-bit password PDFs & share links
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-lg border border-border bg-bg shadow-pop">
                <img
                  src="/preview-workspace.png"
                  alt="ReamVault desktop document vault showing folders, OCR search, and PDF tools"
                  className="block w-full h-auto"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. The Problem */}
        <section className="border-b border-border bg-bg py-10">
          <div className="mx-auto max-w-content px-4 sm:px-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-text">Why people leave bloated scanning apps</h2>
              <p className="text-sm text-text-muted">Built directly around the two frustrations mobile and desktop users report most.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-md border border-border bg-surface p-5 space-y-1.5">
                <h3 className="text-sm font-semibold text-text">Ads blocking urgent saves and shares</h3>
                <p className="text-sm text-text-muted">
                  Waiting out multi-screen video ads just to export a receipt or beat an exam upload cutoff wastes time when seconds count. ReamVault ships zero ad networks and zero interruptions.
                </p>
              </div>
              <div className="rounded-md border border-border bg-surface p-5 space-y-1.5">
                <h3 className="text-sm font-semibold text-text">Quality gates, file caps, and fragile local storage</h3>
                <p className="text-sm text-text-muted">
                  Scans should stay sharp over time without five-page send limits, watermarks, or forced updates wiping your library. Keep high-resolution pages locally or on your own backend.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. How It Works */}
        <section className="border-b border-border bg-surface py-10">
          <div className="mx-auto max-w-content px-4 sm:px-6 space-y-5">
            <h2 className="text-lg font-semibold text-text">How ReamVault works in three steps</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                { step: '1. Capture or Drop Pages', desc: 'Scan single receipts, multi-page packets, 2-sided IDs, or open book spreads—or drop existing images and PDFs from desktop.' },
                { step: '2. Clean, OCR & Sign Locally', desc: 'Adjust four-corner crop, remove shadows, extract text in 41 local languages, and stamp reusable signatures or redactions.' },
                { step: '3. Export or Sync on Your Terms', desc: 'Download unbranded PDFs, .docx, .xlsx, or .pptx decks—or sync to your own database with expiring password links.' },
              ].map((item) => (
                <div key={item.step} className="rounded-md border border-border bg-bg p-5 shadow-card space-y-1.5">
                  <h3 className="text-sm font-semibold text-accent-text">{item.step}</h3>
                  <p className="text-sm text-text-muted">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Key Fixes + Online PDF & OCR Tools */}
        <section className="mx-auto max-w-content px-4 sm:px-6 py-12 space-y-10">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-text">Built to fix the workflow, not trap it</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CORE_FIXES.map((fix) => (
                <div key={fix.title} className="rounded-md border border-border bg-surface p-4 space-y-1.5">
                  <h3 className="text-sm font-semibold text-text">{fix.title}</h3>
                  <p className="text-xs text-text-muted">{fix.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-end justify-between gap-2 mb-6">
              <div>
                <h2 className="text-lg font-semibold text-text">Online PDF & OCR Tools</h2>
                <p className="text-sm text-text-muted">Run any browser PDF workflow immediately or import from your synced cloud library.</p>
              </div>
              <Link href="/app/pdf-tools" className="text-sm font-medium text-accent-text hover:underline">
                Open Mobile PDF Suite
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {WEB_TOOLS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.slug}
                    href={`/tools/${tool.slug}`}
                    className="group rounded-md border border-border bg-surface-elevated p-4 shadow-card transition-colors hover:border-accent"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent-text">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="text-sm font-semibold text-text group-hover:text-accent-text">{tool.title}</h3>
                    </div>
                    <p className="mt-2 text-xs text-text-muted">{tool.desc}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Transparent Pricing */}
        <section className="border-y border-border bg-surface py-12">
          <div className="mx-auto max-w-content px-4 sm:px-6 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-text">Simple pricing: zero ads, zero paywalls</h2>
              <p className="text-sm text-text-muted">Core capture, 41-language OCR, signatures, and self-hosted sync stay unlocked permanently.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {PRICING_TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className={
                    tier.featured
                      ? 'rounded-lg border-2 border-accent bg-bg p-5 shadow-card space-y-3'
                      : 'rounded-lg border border-border bg-bg p-5 shadow-card space-y-3'
                  }
                >
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-text">{tier.name}</h3>
                    <p className="text-xs text-text-muted">{tier.audience}</p>
                  </div>
                  <p className="text-xl font-bold text-accent-text">{tier.price}</p>
                  <ul className="space-y-1.5 text-xs text-text-muted">
                    {tier.items.map((line) => (
                      <li key={line} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. FAQ */}
        <section className="mx-auto max-w-content px-4 sm:px-6 py-12 space-y-6">
          <h2 className="text-lg font-semibold text-text">Frequently asked questions</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {FAQS.map((item) => (
              <div key={item.q} className="rounded-md border border-border bg-surface p-4 space-y-1.5">
                <h3 className="text-sm font-semibold text-text">{item.q}</h3>
                <p className="text-xs text-text-muted">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 7. Final CTA */}
        <section className="border-t border-border bg-surface py-12">
          <div className="mx-auto max-w-content px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-text">Scan paper cleanly. Keep your files yours.</h2>
              <p className="text-sm text-text-muted">Start locally without creating an account, or sign in to sync across devices.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/app/capture">
                <Button size="lg" variant="primary" leftIcon={<Camera className="h-4 w-4" />}>
                  Start Scanning Now
                </Button>
              </Link>
              <Link href="/design">
                <Button size="lg" variant="ghost">Design System</Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-bg py-6">
        <div className="mx-auto max-w-content px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-text-muted">
          <span>ReamVault — Zero-ad, local-first document scanner and PDF vault.</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-text underline">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-text underline">Terms of Service</Link>
            <Link href="/login" className="hover:text-text underline">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
