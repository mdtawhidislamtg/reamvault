'use client';

import React from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CreditCard,
  Eraser,
  FileCheck,
  FileSpreadsheet,
  FileStack,
  FileText,
  Merge,
  PenTool,
  ScanText,
  Scissors,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge } from '@/components/ui';

const TOOL_GROUPS = [
  {
    title: 'PDF Organize & Security',
    items: [
      { href: '/app/pdf-tools?tool=merge_pdf', label: 'Merge PDFs', icon: Merge },
      { href: '/app/pdf-tools?tool=split_pdf', label: 'Split / Extract Pages', icon: Scissors },
      { href: '/app/pdf-tools?tool=compress_pdf', label: 'Compress PDF', icon: FileCheck },
      { href: '/app/pdf-tools?tool=pdf_protect', label: 'Protect PDF Password', icon: FileStack },
    ],
  },
  {
    title: 'Format Conversions',
    items: [
      { href: '/app/pdf-tools?tool=pdf_to_word', label: 'PDF / Image to Word', icon: FileText },
      { href: '/app/pdf-tools?tool=pdf_to_excel', label: 'PDF / Image to Excel', icon: FileSpreadsheet },
      { href: '/app/pdf-tools?tool=pdf_to_ppt', label: 'PDF / Images to PPT', icon: FileStack },
      { href: '/app/pdf-tools?tool=office_to_pdf', label: 'Word / Excel / PPT to PDF', icon: FileText },
    ],
  },
  {
    title: 'Capture & AI Utilities',
    items: [
      { href: '/app/capture/id', label: 'ID Card & Passport A4', icon: CreditCard },
      { href: '/app/capture/book', label: 'Book Dual-Page Mode', icon: BookOpen },
      { href: '/app/ai-tools', label: 'Test Eraser & AI Suite', icon: Eraser },
      { href: '/app/docs/doc-contract-01/sign', label: 'E-Signature Studio', icon: PenTool },
      { href: '/app/docs/doc-contract-01/ocr', label: 'OCR Text & Translate', icon: ScanText },
      { href: '/app/collage', label: 'Collage & Long Image', icon: Sparkles },
    ],
  },
];

/** S07: Categorized Tools Directory & Document Conversion Results History. */
export default function ToolsDirectoryPage() {
  const { snapshot } = useDocScanner();

  return (
    <AppShell title="Tools Directory">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-text-muted">Every scan, PDF, OCR, and AI utility runs free with zero quotas.</p>
          <Badge tone="success">All Tools Unlocked</Badge>
        </div>

        {TOOL_GROUPS.map((grp) => (
          <section key={grp.title} className="space-y-3">
            <h2 className="text-sm font-semibold text-text">{grp.title}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {grp.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex items-center gap-3 rounded-md border border-border bg-surface-elevated p-3.5 shadow-card hover:border-accent"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-text">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-semibold text-text">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}

        <section className="rounded-lg border border-border bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text">Document Conversion Results</h2>
            <Badge tone="neutral">{snapshot.jobs.length}</Badge>
          </div>
          {snapshot.jobs.length === 0 ? (
            <p className="text-xs text-text-muted">No completed conversion jobs yet.</p>
          ) : (
            <div className="space-y-2">
              {snapshot.jobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between rounded-md border border-border bg-bg px-3 py-2 text-xs">
                  <div>
                    <p className="font-semibold text-text">{job.output_filename}</p>
                    <p className="text-text-muted">{job.job_type} · {job.input_summary}</p>
                  </div>
                  <Badge tone="success">{job.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
