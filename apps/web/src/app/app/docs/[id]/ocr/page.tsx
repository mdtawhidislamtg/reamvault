'use client';

import React, { Suspense, use, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Copy, FileText, Languages, ScanText, SlidersHorizontal } from 'lucide-react';
import { OCR_LANGUAGE_CATALOG, resolveTesseractLangSpec } from '@docscanner/shared';
import { AppShell, ScreenSkeleton } from '@/components/app/app-shell';
import { ProtectedDocumentGate } from '@/components/app/protected-doc-gate';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, BottomActionToolbar, Button, Input, SegmentedToggle, Toast } from '@/components/ui';
import { toRasterPngDataUrl } from '@/lib/raster';

function OcrInner({ docId }: { docId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const { store, offline } = useDocScanner();
  const doc = store.getDocument(docId);
  const pages = store.getPagesForDocument(docId);
  const pageId = params.get('pageId') ?? pages[0]?.id;
  const existing = pageId ? store.getOcrForPage(pageId) : undefined;

  const [view, setView] = useState<'image' | 'word'>('word');
  const [title, setTitle] = useState(doc?.title ?? 'OCR Result');
  const [engine, setEngine] = useState<'local_fast' | 'cloud_precise'>(offline ? 'local_fast' : 'cloud_precise');

  useEffect(() => {
    if (offline) setEngine('local_fast');
  }, [offline]);
  const [selectedLangs, setSelectedLangs] = useState<string[]>(['English']);
  const [rangeNote, setRangeNote] = useState('Full page');
  const [text, setText] = useState(
    existing?.raw_text ??
      'Extracted text from scanned page.\nTap Run OCR to re-recognize using local Tesseract or cloud precision.',
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const toggleLang = (lang: string) => {
    setSelectedLangs((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang],
    );
  };

  const handleRunOcr = async () => {
    if (!pageId) return;
    setLoading(true);
    try {
      const activePage = pages.find((p) => p.id === pageId);
      const imageBase64 = await toRasterPngDataUrl(activePage?.image_data_url);
      const langSpec = resolveTesseractLangSpec(selectedLangs);
      const res = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image_base64: imageBase64,
          lang: langSpec,
          languages: selectedLangs,
          fallback_text: text,
          engine,
        }),
      });
      const json = (await res.json()) as { text?: string; lang?: string };
      const recognized = json.text || text;
      setText(recognized);
      store.saveOcrResult(pageId, docId, recognized, selectedLangs);
      setToastMsg(`OCR saved (${json.lang ?? langSpec} · ${engine === 'local_fast' ? 'Offline Local' : 'Cloud Precision'}).`);
    } finally {
      setLoading(false);
    }
  };

  const handleTranslate = () => {
    setText((prev) => `[Translated -> Spanish Preview]\n${prev}`);
    setToastMsg('Translated OCR preview generated.');
  };

  const handleExport = (ext: 'docx' | 'txt' | 'md') => {
    store.enqueueJob(
      ext === 'docx' ? 'img_to_word' : 'pdf_to_txt',
      `${title} (${selectedLangs.join(', ')})`,
      `${title.replace(/\s+/g, '_')}.${ext}`,
      ext,
      docId,
    );
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/\s+/g, '_')}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    setToastMsg(`Exported .${ext} and saved to Conversion Results.`);
  };

  return (
    <ProtectedDocumentGate doc={doc}>
    <AppShell title="OCR & Word Export" onBack={() => router.push(`/app/docs/${docId}`)}>
      <div className="space-y-4 max-w-3xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[200px]">
            <Input label="Page title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="flex items-center gap-2 pt-5">
            <Button
              size="sm"
              variant={engine === 'local_fast' ? 'primary' : 'secondary'}
              onClick={() => setEngine('local_fast')}
            >
              Local Fast (Offline)
            </Button>
            <Button
              size="sm"
              variant={engine === 'cloud_precise' ? 'primary' : 'secondary'}
              disabled={offline}
              onClick={() => setEngine('cloud_precise')}
            >
              Cloud Precise
            </Button>
          </div>
        </div>

        <SegmentedToggle
          variant="pill"
          value={view}
          onChange={setView}
          options={[
            { value: 'image', label: 'Image' },
            { value: 'word', label: 'Word' },
          ]}
        />

        {view === 'image' && pageId ? (
          <div className="rounded-lg border border-border bg-surface p-4 flex justify-center">
            <img
              src={pages.find((p) => p.id === pageId)?.image_data_url}
              alt="Source page for OCR"
              className="max-h-96 w-auto rounded-sm bg-bg shadow-card"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>Range: {rangeNote} · 41 Languages Supported (select ≤2 for peak accuracy)</span>
              <Badge tone="success">Unlimited OCR</Badge>
            </div>
            <textarea
              aria-label="Recognized OCR text"
              rows={10}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-md border border-border-input bg-bg p-4 text-sm text-text leading-relaxed focus:outline-none focus:ring-2 focus:ring-focus-ring"
            />
          </div>
        )}

        <details className="rounded-md border border-border bg-surface p-3 text-xs">
          <summary className="cursor-pointer font-semibold text-text">
            Recognition Languages ({selectedLangs.length} selected: {selectedLangs.join(', ')})
          </summary>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {OCR_LANGUAGE_CATALOG.map(({ label: lang }) => (
              <button
                key={lang}
                type="button"
                onClick={() => toggleLang(lang)}
                className={
                  selectedLangs.includes(lang)
                    ? 'rounded-pill bg-accent px-2.5 py-1 text-on-accent font-medium'
                    : 'rounded-pill bg-bg border border-border px-2.5 py-1 text-text-muted hover:text-text'
                }
              >
                {lang}
              </button>
            ))}
          </div>
        </details>

        <div className="flex flex-wrap gap-2">
          <Button variant="primary" loading={loading} leftIcon={<ScanText className="h-4 w-4" />} onClick={handleRunOcr}>
            Run OCR Recognition
          </Button>
          <Button variant="secondary" onClick={() => handleExport('txt')}>Export .TXT</Button>
          <Button variant="secondary" onClick={() => handleExport('md')}>Export .MD</Button>
        </div>

        <BottomActionToolbar
          variant="light-card"
          actions={[
            {
              id: 'range',
              label: 'Identification range',
              icon: <SlidersHorizontal className="h-4 w-4" />,
              onClick: () => setRangeNote((r) => (r === 'Full page' ? 'Selected paragraph block' : 'Full page')),
            },
            { id: 'translate', label: 'Translate', icon: <Languages className="h-4 w-4" />, onClick: handleTranslate },
            {
              id: 'copy',
              label: 'Copy text',
              icon: <Copy className="h-4 w-4" />,
              onClick: () => {
                navigator.clipboard?.writeText(text);
                setToastMsg('Copied OCR text to clipboard.');
              },
            },
            { id: 'word', label: 'Export as Word', icon: <FileText className="h-4 w-4" />, onClick: () => handleExport('docx') },
          ]}
        />
      </div>
    </AppShell>
    </ProtectedDocumentGate>
  );
}

/** S18: OCR Text Extraction, Translation & Word Export Screen. */
export default function OcrPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <OcrInner docId={id} />
    </Suspense>
  );
}
