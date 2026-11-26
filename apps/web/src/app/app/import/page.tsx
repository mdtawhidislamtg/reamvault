'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, FileText, Image as ImageIcon } from 'lucide-react';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Dropzone, Input, Toast } from '@/components/ui';

/** S13: Gallery Image & PDF/Office Import Queue. */
export default function ImportQueuePage() {
  const router = useRouter();
  const { store, snapshot } = useDocScanner();
  const [title, setTitle] = useState(`Imported_${new Date().toISOString().slice(0, 10)}`);
  const [queuedFiles, setQueuedFiles] = useState<Array<{ name: string; size: number; dataUrl: string; isPdf: boolean }>>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = (files: FileList) => {
    setError(null);
    Array.from(files).forEach((file) => {
      if (file.size > 100 * 1024 * 1024) {
        setError(`${file.name} exceeds the 100 MB import recommendation.`);
        return;
      }
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const isImage = file.type.startsWith('image/');
      if (!isPdf && !isImage && !/\.(docx|xlsx|pptx|txt)$/i.test(file.name)) {
        setError(`Unsupported file type: ${file.name}`);
        return;
      }

      if (isImage) {
        const reader = new FileReader();
        reader.onload = () => {
          setQueuedFiles((prev) => [
            ...prev,
            { name: file.name, size: file.size, dataUrl: String(reader.result ?? ''), isPdf: false },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        setQueuedFiles((prev) => [
          ...prev,
          {
            name: file.name,
            size: file.size,
            dataUrl: snapshot.pages[0]?.image_data_url ?? '',
            isPdf: true,
          },
        ]);
      }
    });
  };

  const handleCommitImport = () => {
    if (queuedFiles.length === 0) return;
    const hasPdf = queuedFiles.some((f) => f.isPdf);
    const doc = store.createDocument({
      title,
      doc_type: hasPdf ? 'imported_pdf' : 'scan',
      source_format: hasPdf ? 'pdf' : 'image',
      pages: queuedFiles.map((f) => ({ image_data_url: f.dataUrl })),
    });
    router.push(hasPdf ? `/app/docs/${doc.id}` : `/app/crop?docId=${doc.id}`);
  };

  return (
    <AppShell title="Import Files & Photos" onBack={() => router.push('/app')}>
      <div className="space-y-5 max-w-2xl">
        <Input label="Target Document Title" value={title} onChange={(e) => setTitle(e.target.value)} />

        <Dropzone
          accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,.pptx"
          hint="Import photos for scanning/OCR or existing PDFs & Office docs (PDFs up to 100 MB supported)."
          error={error ?? undefined}
          onFilesSelected={handleFiles}
        />

        {queuedFiles.length > 0 && (
          <div className="space-y-3 rounded-lg border border-border bg-surface p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-text">Import Queue ({queuedFiles.length})</h2>
              <Badge tone="accent">Ready</Badge>
            </div>
            <ul className="space-y-2">
              {queuedFiles.map((f, idx) => (
                <li key={`${f.name}-${idx}`} className="flex items-center justify-between rounded-md border border-border bg-bg px-3 py-2 text-xs">
                  <span className="flex items-center gap-2 font-medium text-text truncate">
                    {f.isPdf ? <FileText className="h-4 w-4 text-accent-text" aria-hidden="true" /> : <ImageIcon className="h-4 w-4 text-accent-text" aria-hidden="true" />}
                    {f.name}
                  </span>
                  <span className="text-text-muted">{Math.max(1, Math.round(f.size / 1024))} KB</span>
                </li>
              ))}
            </ul>
            <Button variant="primary" size="lg" className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />} onClick={handleCommitImport}>
              Import & Continue
            </Button>
          </div>
        )}

        <Toast variant="info" message="No file count limits or watermarks on imported files." />
      </div>
    </AppShell>
  );
}
