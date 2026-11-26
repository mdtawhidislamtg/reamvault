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
  { slug: 'image-to-text', title: 'Image to Text (OCR)', desc: 'Extract searchable text across 40+ languages.', icon: ScanText },
  { slug: 'sign-pdf', title: 'Sign PDF', desc: 'Draw, scan, or upload unlimited e-signatures.', icon: PenTool },
  { slug: 'add-watermark-to-pdf', title: 'Add Watermark', desc: 'Apply custom text or anti-theft tiled watermarks.', icon: Stamp },
  { slug: 'protect-pdf', title: 'Protect PDF', desc: 'Lock confidential PDFs with an access password.', icon: Lock },
];

/** S26: Public Web Landing & Online PDF Tools Directory. */
export default function WebLandingPage() {
  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      <header className="border-b border-border bg-bg sticky top-0 z-20">
        <div className="mx-auto flex h-header max-w-content items-center justify-between px-4 sm:px-6">
          <Link href="/" className="text-base font-bold text-text flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-accent-text" aria-hidden="true" />
            <span>DocScanner Suite</span>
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
        <section className="border-b border-border bg-surface py-12 sm:py-16">
          <div className="mx-auto max-w-content px-4 sm:px-6">
            <Badge tone="success">100% Free · Zero Watermarks · Own Backend & Storage</Badge>
            <h1 className="mt-4 max-w-2xl text-xl sm:text-display font-bold text-text tracking-tight">
              Scan paper to HD PDF, extract text with OCR, and edit PDFs anywhere.
            </h1>
            <p className="mt-3 max-w-xl text-base text-text-muted">
              A complete clean-room document scanner and PDF productivity suite with unlimited scans, offline-first Android capture, e-signatures, and desktop browser tools—with zero subscriptions or paywalls.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/app">
                <Button size="lg" variant="primary" leftIcon={<Camera className="h-5 w-5" />}>
                  Launch Scanner Workspace
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button size="lg" variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Open Web Dashboard
                </Button>
              </Link>
              <Link href="/design">
                <Button size="lg" variant="ghost">Design System</Button>
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-4 text-xs text-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                Watermark-free HD exports
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                Unlimited OCR & conversions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                Password-protected PDFs & share links
              </span>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-content px-4 sm:px-6 py-12">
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
        </section>
      </main>
    </div>
  );
}
