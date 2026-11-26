'use client';

import React, { Suspense, use, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, PenTool, Stamp, Upload } from 'lucide-react';
import { AppShell, ScreenSkeleton } from '@/components/app/app-shell';
import { ProtectedDocumentGate } from '@/components/app/protected-doc-gate';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Input, InteractiveTransformBox, Toast } from '@/components/ui';

function SignInner({ docId }: { docId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const { snapshot, store } = useDocScanner();
  const doc = store.getDocument(docId);
  const pages = store.getPagesForDocument(docId);
  const pageId = params.get('pageId') ?? pages[0]?.id;
  const page = pages.find((p) => p.id === pageId);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [sigName, setSigName] = useState('New Signature');
  const [selectedTplId, setSelectedTplId] = useState(snapshot.signatureTemplates[0]?.id ?? '');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const r = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#111827';
    setDrawing(true);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const r = canvas.getBoundingClientRect();
    ctx.lineTo(((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height);
    ctx.stroke();
  };

  const handleSaveDrawnSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const tpl = store.createSignature(sigName, 'signature', dataUrl, 'drawn');
    setSelectedTplId(tpl.id);
    setToastMsg(`Saved "${tpl.name}" (unlimited signature library).`);
  };

  const handleImportSignature = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const tpl = store.createSignature(file.name.replace(/\.[^.]+$/, ''), 'signature', String(reader.result ?? ''), 'imported');
      setSelectedTplId(tpl.id);
      setToastMsg('Imported signature image.');
    };
    reader.readAsDataURL(file);
  };

  const handlePlace = (applyAll: boolean) => {
    if (!pageId || !selectedTplId) return;
    store.placeSignature(pageId, docId, selectedTplId, applyAll);
    setToastMsg(applyAll ? `Signature applied to all ${pages.length} pages.` : 'Signature placed on current page.');
  };

  const activeTpl = snapshot.signatureTemplates.find((t) => t.id === selectedTplId);

  return (
    <ProtectedDocumentGate doc={doc}>
    <AppShell title="E-Signature & Stamp Studio" onBack={() => router.push(`/app/docs/${docId}`)}>
      <div className="space-y-5 max-w-4xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-lg border border-border bg-surface p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-text">Draw, Scan, or Import Signature</h2>
              <Badge tone="success">Unlimited Free Templates</Badge>
            </div>

            <Input label="Template Name" value={sigName} onChange={(e) => setSigName(e.target.value)} />

            <canvas
              ref={canvasRef}
              width={420}
              height={140}
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={() => setDrawing(false)}
              className="w-full h-36 rounded-md border border-border-input bg-bg touch-none cursor-crosshair"
            />

            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="primary" leftIcon={<PenTool className="h-3.5 w-3.5" />} onClick={handleSaveDrawnSignature}>
                Save Drawn Signature
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => canvasRef.current?.getContext('2d')?.clearRect(0, 0, 420, 140)}
              >
                Clear Pad
              </Button>
              <label className="inline-flex items-center gap-1.5 rounded-md border border-border-input bg-bg px-3 h-8 text-xs font-semibold text-text cursor-pointer hover:bg-surface-hover">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Import PNG/JPG
                <input type="file" accept="image/png,image/jpeg" className="sr-only" onChange={handleImportSignature} />
              </label>
            </div>

            <div className="border-t border-border pt-3 space-y-2">
              <h3 className="text-xs font-semibold text-text">Saved Templates ({snapshot.signatureTemplates.length})</h3>
              <div className="flex flex-wrap gap-2">
                {snapshot.signatureTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTplId(tpl.id)}
                    className={
                      tpl.id === selectedTplId
                        ? 'rounded-md border-2 border-accent bg-accent-soft p-2 text-xs font-semibold text-accent-text flex items-center gap-2'
                        : 'rounded-md border border-border bg-bg p-2 text-xs text-text flex items-center gap-2 hover:bg-surface-hover'
                    }
                  >
                    {tpl.kind === 'stamp' && <Stamp className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{tpl.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-lg border border-border bg-surface p-4">
            <h2 className="text-sm font-semibold text-text">Placement Preview</h2>
            <div className="relative rounded-md border border-border bg-bg p-4 flex flex-col items-center gap-4">
              {page && (
                <img src={page.image_data_url} alt="Page signature preview" className="max-h-72 w-auto rounded-sm" />
              )}
              {activeTpl && (
                <InteractiveTransformBox
                  label={activeTpl.name}
                  onApplyAll={() => handlePlace(true)}
                  onDelete={() => setToastMsg('Removed preview placement.')}
                >
                  <img src={activeTpl.image_data_url} alt={activeTpl.name} className="h-14 w-auto" />
                </InteractiveTransformBox>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" leftIcon={<Check className="h-4 w-4" />} onClick={() => handlePlace(false)}>
                Place on This Page
              </Button>
              <Button variant="secondary" onClick={() => handlePlace(true)}>
                Apply to All Pages ({pages.length})
              </Button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
    </ProtectedDocumentGate>
  );
}

/** S20: E-Signature Studio & Placement Screen. */
export default function SignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <SignInner docId={id} />
    </Suspense>
  );
}
