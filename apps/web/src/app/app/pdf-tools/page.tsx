'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, FileStack, Play } from 'lucide-react';
import { type JobType } from '@docscanner/shared';
import { AppShell, ScreenSkeleton } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Input, Toast } from '@/components/ui';

const PDF_JOB_CATALOG: Array<{ id: JobType; label: string; outExt: string }> = [
  { id: 'merge_pdf', label: 'Merge Multiple PDFs / Cross-Folder Docs', outExt: 'pdf' },
  { id: 'split_pdf', label: 'Split PDF by Page Range', outExt: 'pdf' },
  { id: 'extract_pdf', label: 'Extract Selected Pages', outExt: 'pdf' },
  { id: 'compress_pdf', label: 'Compress / Reduce PDF Size', outExt: 'pdf' },
  { id: 'pdf_protect', label: 'Protect PDF with Access Password', outExt: 'pdf' },
  { id: 'pdf_watermark_add', label: 'Add Watermark to PDF', outExt: 'pdf' },
  { id: 'pdf_watermark_remove', label: 'Remove Watermark from PDF (<=100p)', outExt: 'pdf' },
  { id: 'pdf_to_word', label: 'PDF to Word (.docx)', outExt: 'docx' },
  { id: 'pdf_to_excel', label: 'PDF to Excel (.xlsx)', outExt: 'xlsx' },
  { id: 'pdf_to_ppt', label: 'PDF to PowerPoint (.pptx)', outExt: 'pptx' },
  { id: 'pdf_to_jpg', label: 'PDF to JPG Images (ZIP)', outExt: 'zip' },
  { id: 'pdf_to_long_image', label: 'PDF to Long Image', outExt: 'png' },
  { id: 'pdf_to_txt', label: 'PDF to Plain TXT', outExt: 'txt' },
  { id: 'pdf_to_md', label: 'PDF to Markdown (.md)', outExt: 'md' },
  { id: 'office_to_pdf', label: 'Word / Excel / PPT to PDF', outExt: 'pdf' },
  { id: 'office_upgrade', label: 'Upgrade Legacy DOC/XLS/PPT', outExt: 'docx' },
];

function PdfToolsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { snapshot, store } = useDocScanner();
  const initialTool = (params.get('tool') as JobType) || 'merge_pdf';

  const activeDocs = store.listDocuments({ trashed: false });
  const [selectedJob, setSelectedJob] = useState<JobType>(initialTool);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>(() => {
    const mergeParam = params.get('merge');
    if (mergeParam) return mergeParam.split(',').filter(Boolean);
    return activeDocs.slice(0, 2).map((d) => d.id);
  });
  const [pageRange, setPageRange] = useState('1-2');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const toggleDoc = (id: string) => {
    setSelectedDocIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleRun = () => {
    const spec = PDF_JOB_CATALOG.find((j) => j.id === selectedJob) ?? PDF_JOB_CATALOG[0];
    const names = activeDocs
      .filter((d) => selectedDocIds.includes(d.id))
      .map((d) => d.title)
      .join(' + ');
    const outName = `DocScanner_${spec.id}_${new Date().toISOString().slice(0, 10)}.${spec.outExt}`;
    store.enqueueJob(
      spec.id,
      `${names || 'Uploaded File'} (pages ${pageRange})`,
      outName,
      spec.outExt,
      selectedDocIds[0] ?? null,
    );
    setToastMsg(`Completed ${spec.label} -> ${outName}`);
  };

  return (
    <AppShell title="PDF Tools & Converter Suite" onBack={() => router.push('/app/tools')}>
      <div className="space-y-6 max-w-4xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileStack className="h-5 w-5 text-accent-text" aria-hidden="true" />
            <h2 className="text-base font-semibold text-text">Select Tool & Input Documents</h2>
          </div>
          <Badge tone="success">No File Quotas · No Points Needed</Badge>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="min-w-0 space-y-3 rounded-lg border border-border bg-surface p-4">
            <label className="block text-xs space-y-1">
              <span className="font-semibold text-text">Operation</span>
              <select
                value={selectedJob}
                onChange={(e) => setSelectedJob(e.target.value as JobType)}
                className="w-full h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text"
              >
                {PDF_JOB_CATALOG.map((j) => (
                  <option key={j.id} value={j.id}>{j.label}</option>
                ))}
              </select>
            </label>

            <Input label="Page Range / Extraction Rule" value={pageRange} onChange={(e) => setPageRange(e.target.value)} helperText="Example: 1-3, 5 (used for Split / Extract / Delete)" />

            <div className="space-y-2 pt-2">
              <p className="text-xs font-semibold text-text">Pick Source Documents Across Folders</p>
              {activeDocs.map((d) => (
                <label key={d.id} className="flex items-center justify-between gap-2 rounded-md border border-border bg-bg px-3 py-2 text-xs cursor-pointer">
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedDocIds.includes(d.id)}
                      onChange={() => toggleDoc(d.id)}
                    />
                    <span className="truncate font-medium text-text">{d.title}</span>
                  </span>
                  <span className="text-text-muted shrink-0">{d.page_count}p</span>
                </label>
              ))}
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={selectedDocIds.length === 0}
              leftIcon={<Play className="h-4 w-4" />}
              onClick={handleRun}
            >
              Run PDF Operation
            </Button>
          </div>

          <div className="min-w-0 space-y-3 rounded-lg border border-border bg-surface p-4">
            <h2 className="text-sm font-semibold text-text">Conversion Results History</h2>
            {snapshot.jobs.map((job) => (
              <div key={job.id} className="rounded-md border border-border bg-bg p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text truncate">{job.output_filename}</span>
                  <Badge tone="success">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    {job.status}
                  </Badge>
                </div>
                <p className="text-text-muted">{job.input_summary}</p>
                {job.result_preview && <p className="text-accent-text">{job.result_preview}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

/** S23: Full PDF Tools Suite (Merge, Split, Extract, Compress, Convert, Conversion History). */
export default function PdfToolsPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <PdfToolsInner />
    </Suspense>
  );
}
