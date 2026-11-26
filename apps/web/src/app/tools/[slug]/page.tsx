'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import { buildCleanPdfBytes, type JobType } from '@docscanner/shared';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Dropzone, PasswordField, Toast } from '@/components/ui';

const SLUG_META: Record<string, { title: string; jobType: JobType; ext: string; desc: string }> = {
  'merge-pdf': { title: 'Merge PDF Files Online', jobType: 'merge_pdf', ext: 'pdf', desc: 'Combine multiple PDFs into one ordered file.' },
  'split-pdf': { title: 'Split PDF Online', jobType: 'split_pdf', ext: 'pdf', desc: 'Split large PDFs into separate page ranges.' },
  'extract-pdf-pages': { title: 'Extract PDF Pages', jobType: 'extract_pdf', ext: 'pdf', desc: 'Select and export specific pages into a new PDF.' },
  'rotate-pdf': { title: 'Rotate PDF Pages', jobType: 'extract_pdf', ext: 'pdf', desc: 'Rotate individual or all PDF pages 90°/180°.' },
  'delete-pdf-pages': { title: 'Delete PDF Pages', jobType: 'split_pdf', ext: 'pdf', desc: 'Remove unwanted pages cleanly from any PDF.' },
  'compress-pdf': { title: 'Compress PDF Online', jobType: 'compress_pdf', ext: 'pdf', desc: 'Reduce PDF size while keeping text readable.' },
  'pdf-to-word': { title: 'PDF to Word Converter', jobType: 'pdf_to_word', ext: 'docx', desc: 'Convert PDFs into editable .docx files.' },
  'pdf-to-excel': { title: 'PDF to Excel Converter', jobType: 'pdf_to_excel', ext: 'xlsx', desc: 'Convert tables in PDFs into .xlsx workbooks.' },
  'pdf-to-ppt': { title: 'PDF to PowerPoint', jobType: 'pdf_to_ppt', ext: 'pptx', desc: 'Convert PDF slides into editable .pptx decks.' },
  'pdf-to-jpg': { title: 'PDF to JPG Images', jobType: 'pdf_to_jpg', ext: 'zip', desc: 'Render each PDF page as a high-res JPG.' },
  'word-to-pdf': { title: 'Word to PDF Converter', jobType: 'office_to_pdf', ext: 'pdf', desc: 'Turn DOC/DOCX files into clean PDFs.' },
  'excel-to-pdf': { title: 'Excel to PDF Converter', jobType: 'office_to_pdf', ext: 'pdf', desc: 'Export Excel workbooks cleanly to PDF.' },
  'ppt-to-pdf': { title: 'PowerPoint to PDF', jobType: 'office_to_pdf', ext: 'pdf', desc: 'Export PPT/PPTX presentations to PDF.' },
  'jpg-to-pdf': { title: 'JPG to PDF Converter', jobType: 'merge_pdf', ext: 'pdf', desc: 'Combine JPG/PNG scans into a watermark-free PDF.' },
  'image-to-text': { title: 'Image to Text (OCR)', jobType: 'pdf_to_txt', ext: 'txt', desc: 'Extract editable text from images across 40+ languages.' },
  'add-watermark-to-pdf': { title: 'Add Watermark to PDF', jobType: 'pdf_watermark_add', ext: 'pdf', desc: 'Tile custom watermarks across PDF pages.' },
  'protect-pdf': { title: 'Protect PDF with Password', jobType: 'pdf_protect', ext: 'pdf', desc: 'Require an opening password before viewing.' },
  'sign-pdf': { title: 'Sign PDF Online', jobType: 'pdf_protect', ext: 'pdf', desc: 'Add handwritten signatures and seals to PDFs.' },
};

/** S30: Web Online PDF Tool Workspace (/tools/[slug]). */
export default function WebOnlinePdfToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { snapshot, store } = useDocScanner();
  const meta = SLUG_META[slug] ?? {
    title: slug.replace(/-/g, ' ').toUpperCase(),
    jobType: 'merge_pdf' as JobType,
    ext: 'pdf',
    desc: 'Process files directly in your browser or import from your synced cloud library.',
  };

  const [files, setFiles] = useState<string[]>([]);
  const [password, setPassword] = useState('');
  const [completedFile, setCompletedFile] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const handleImportFromCloud = () => {
    const first = snapshot.documents[0];
    if (first) setFiles((prev) => [...prev, `${first.title}.pdf`]);
  };

  const handleProcess = () => {
    const outName = `${slug}-output.${meta.ext}`;
    store.enqueueJob(meta.jobType, files.join(', ') || 'Workspace Sample', outName, meta.ext);
    setCompletedFile(outName);
  };

  const handleDownloadResult = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const filename = completedFile ?? `${slug}.${meta.ext}`;
      const res = await fetch('/api/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: filename.replace(/\.[^.]+$/, ''),
          output_format: meta.ext,
          password: password.length >= 4 ? password : undefined,
          compress_preset: slug === 'compress-pdf' ? 'compact' : undefined,
          pages: [
            {
              title: meta.title,
              lines: [
                `Processed inputs: ${files.join(', ') || 'Workspace file'}`,
                'Exported free & watermark-free via DocScanner Worker.',
              ],
            },
          ],
        }),
      });
      const blob = res.ok
        ? await res.blob()
        : new Blob(
            [
              buildCleanPdfBytes(
                [{ title: meta.title, lines: [`Processed inputs: ${files.join(', ') || 'Workspace file'}`, 'Exported free & watermark-free.'] }],
                { page_size: 'A4', orientation: 'portrait', margin_mm: 10, show_page_numbers: true },
                meta.title,
              ).buffer as ArrayBuffer,
            ],
            { type: 'application/pdf' },
          );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      <header className="h-header border-b border-border px-4 sm:px-6 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All Tools
        </Link>
        <Badge tone="success">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          256-bit TLS · Free & Unlimited
        </Badge>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 py-10 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-xl font-bold text-text">{meta.title}</h1>
          <p className="text-sm text-text-muted">{meta.desc}</p>
        </div>

        <Dropzone
          onFilesSelected={(list) => setFiles((prev) => [...prev, ...Array.from(list).map((f) => f.name)])}
          onImportFromCloud={handleImportFromCloud}
        />

        {slug === 'protect-pdf' && (
          <PasswordField label="Opening Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        )}

        {files.length > 0 && (
          <div className="rounded-md border border-border bg-surface p-4 space-y-3">
            <h2 className="text-xs font-semibold text-text">Selected Files ({files.length})</h2>
            <ul className="space-y-1 text-xs text-text-muted">
              {files.map((fn, idx) => (
                <li key={`${fn}-${idx}`}>{idx + 1}. {fn}</li>
              ))}
            </ul>
            <Button variant="primary" size="lg" className="w-full" onClick={handleProcess}>
              Run {meta.title}
            </Button>
          </div>
        )}

        {completedFile && (
          <div className="rounded-lg border border-success bg-success-soft p-4 space-y-3">
            <Toast variant="success" message={`Ready: ${completedFile}`} />
            <div className="flex gap-2">
              <Button variant="primary" leftIcon={<Download className="h-4 w-4" />} onClick={handleDownloadResult}>
                Download Result
              </Button>
              <Link href="/dashboard">
                <Button variant="secondary" leftIcon={<CheckCircle2 className="h-4 w-4" />}>
                  View in Cloud Dashboard
                </Button>
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
