'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Camera,
  Eraser,
  FileSpreadsheet,
  HelpCircle,
  MessageSquare,
  Ruler,
  ScanEye,
  Sigma,
  Sparkles,
} from 'lucide-react';
import { type JobType } from '@docscanner/shared';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Input, Toast } from '@/components/ui';
import { toRasterPngDataUrl } from '@/lib/raster';

const AI_TOOLS: Array<{
  id: JobType | 'ask_ai' | 'solver_ai' | 'measure' | 'countcam' | 'scrollshot';
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  unverifiedUi?: boolean;
}> = [
  { id: 'test_erase', label: 'Test Paper Handwriting Eraser', desc: 'Clears handwritten answers while preserving printed questions.', icon: Eraser },
  { id: 'photo_restore', label: 'Old Photo HD Restoration', desc: 'Repairs scratches, creases, and fading on vintage prints.', icon: Sparkles },
  { id: 'receipt_extract', label: 'Invoice & Receipt Structured JSON', desc: 'Extracts vendor, date, tax number, and line totals.', icon: FileSpreadsheet },
  { id: 'formula_extract', label: 'Math Formula Extractor (LaTeX)', desc: 'Detects equations and exports stitched PNG + LaTeX.', icon: Sigma },
  { id: 'tamper_check', label: 'AI Tamper / Splice Detection', desc: 'Assesses copy-move, erasing, or splicing risk on images.', icon: ScanEye },
  { id: 'ai_detect', label: 'AI-Generated Image Risk Check', desc: 'Evaluates synthetic image probability.', icon: HelpCircle },
  { id: 'ask_ai', label: 'Ask AI Document Q&A', desc: 'Ask grounded questions across your OCR text using BYOK LLM.', icon: MessageSquare },
  { id: 'solver_ai', label: 'Solver AI Step-by-Step Math', desc: 'Recognizes academic prompts (exact original Android UI unknown).', icon: Sparkles, unverifiedUi: true },
  { id: 'measure', label: 'Measure Dimensions', desc: 'Camera measurement helper (exact original Android UI unknown).', icon: Ruler, unverifiedUi: true },
  { id: 'countcam', label: 'CountCam Object Counter', desc: 'Counts repeated objects in frame (exact original Android UI unknown).', icon: Camera, unverifiedUi: true },
];

/** S25: Specialized AI & App-Only Utilities Hub. */
export default function AiToolsHubPage() {
  const router = useRouter();
  const { snapshot, store, offline } = useDocScanner();
  const [selectedTool, setSelectedTool] = useState(AI_TOOLS[0].id);
  const [selectedDocId, setSelectedDocId] = useState(snapshot.documents[0]?.id ?? '');
  const [prompt, setPrompt] = useState('Summarize key payment terms and amounts in this document.');
  const [outputJson, setOutputJson] = useState<string | null>(null);
  const [resultImageUrl, setResultImageUrl] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleRunTool = async () => {
    if (running) return;
    setRunning(true);
    setResultImageUrl(null);
    const doc = store.getDocument(selectedDocId);
    const pages = doc ? store.getPagesForDocument(doc.id) : [];
    const ocr = snapshot.ocrResults.find((o) => o.document_id === selectedDocId);
    const needsImage = ['test_erase', 'photo_restore', 'tamper_check', 'ai_detect'].includes(selectedTool);

    try {
      const image_base64 = needsImage && pages[0]?.image_data_url
        ? await toRasterPngDataUrl(pages[0].image_data_url)
        : undefined;

      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: selectedTool,
          document_id: selectedDocId || undefined,
          title: doc?.title,
          text: ocr?.raw_text,
          prompt,
          image_base64,
        }),
      });
      const data = (await res.json()) as {
        text?: string;
        image_data_url?: string;
        result?: unknown;
        error?: string;
      };

      if (!res.ok) {
        setOutputJson(data.error ?? `AI tool error (${res.status}).`);
      } else {
        if (typeof data.image_data_url === 'string') {
          setResultImageUrl(data.image_data_url);
        }
        if (typeof data.text === 'string') {
          setOutputJson(data.text);
        } else {
          setOutputJson(JSON.stringify(data.result ?? data, null, 2));
        }

        if (selectedTool === 'receipt_extract') {
          store.enqueueJob('receipt_extract', doc?.title ?? 'Receipt', 'receipt_fields.json', 'json', selectedDocId);
        } else if (selectedTool === 'formula_extract') {
          store.enqueueJob('formula_extract', doc?.title ?? 'Exam Sheet', 'formulas.tex', 'tex', selectedDocId);
        } else if (selectedTool === 'tamper_check' || selectedTool === 'ai_detect') {
          store.enqueueJob(selectedTool, doc?.title ?? 'Image', 'authenticity_report.json', 'json', selectedDocId);
        } else if (selectedTool === 'test_erase' || selectedTool === 'photo_restore') {
          store.enqueueJob(selectedTool, doc?.title ?? 'Image', `${selectedTool}_cleaned.png`, 'png', selectedDocId);
        }
      }
      setToastMsg(`Executed ${selectedTool}.`);
    } catch {
      setOutputJson('Offline or network unavailable while running AI utility.');
      setToastMsg(`Could not reach /api/ai for ${selectedTool}.`);
    } finally {
      setRunning(false);
    }
  };

  return (
    <AppShell title="Specialized AI Utilities" onBack={() => router.push('/app/tools')}>
      <div className="space-y-6 max-w-4xl">
        {offline && (
          <Toast variant="warning" message="You are offline. Cloud/BYOK AI tools queue or require internet connection." />
        )}
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {AI_TOOLS.map((t) => {
            const Icon = t.icon;
            const active = selectedTool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTool(t.id)}
                className={
                  active
                    ? 'text-left rounded-md border-2 border-accent bg-accent-soft p-3.5 space-y-1.5'
                    : 'text-left rounded-md border border-border bg-surface-elevated p-3.5 space-y-1.5 hover:border-border-input'
                }
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4 text-accent-text" aria-hidden="true" />
                  {t.unverifiedUi && <Badge tone="warning">UI Spec Unknown</Badge>}
                </div>
                <p className="text-sm font-semibold text-text">{t.label}</p>
                <p className="text-xs text-text-muted">{t.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="rounded-lg border border-border bg-surface p-4 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block text-xs space-y-1">
              <span className="font-semibold text-text">Target Document</span>
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="w-full h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text"
              >
                {snapshot.documents.filter((d) => !d.is_trashed).map((d) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </label>
            <Input label="AI Prompt / Extraction Goal" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          </div>

          <Button variant="primary" size="md" disabled={running} onClick={handleRunTool}>
            {running ? 'Running Utility...' : 'Run Selected Utility'}
          </Button>

          {resultImageUrl && (
            <div className="rounded-md border border-border bg-bg p-3">
              <p className="text-xs font-semibold text-text mb-2">Processed Image Output</p>
              <img
                src={resultImageUrl}
                alt="Processed AI utility output"
                className="max-h-64 rounded border border-border object-contain"
              />
            </div>
          )}

          {outputJson && (
            <pre className="whitespace-pre-wrap rounded-md border border-border bg-bg p-4 text-xs font-mono text-text">
              {outputJson}
            </pre>
          )}
        </div>
      </div>
    </AppShell>
  );
}
