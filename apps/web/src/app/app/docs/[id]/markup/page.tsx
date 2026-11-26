'use client';

import React, { Suspense, use, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eraser, Highlighter, PenTool, Shield, StickyNote, Trash2, Type } from 'lucide-react';
import { AppShell, ScreenSkeleton } from '@/components/app/app-shell';
import { ProtectedDocumentGate } from '@/components/app/protected-doc-gate';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Input, SliderControl, Toast } from '@/components/ui';

type MarkupTool = 'brush' | 'highlight' | 'redact' | 'text_box' | 'note' | 'watermark' | 'anti_theft' | 'ai_erase';

function MarkupInner({ docId }: { docId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const { snapshot, store } = useDocScanner();
  const doc = store.getDocument(docId);
  const pages = store.getPagesForDocument(docId);
  const pageId = params.get('pageId') ?? pages[0]?.id;
  const page = pages.find((p) => p.id === pageId);
  const initialTool = (params.get('tool') as MarkupTool) || 'brush';

  const [tool, setTool] = useState<MarkupTool>(initialTool);
  const [textDraft, setTextDraft] = useState('CONFIDENTIAL · INTERNAL USE');
  const [opacity, setOpacity] = useState(25);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);

  const layers = snapshot.annotations.filter((a) => a.page_id === pageId);

  const startStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!['brush', 'highlight', 'redact', 'ai_erase'].includes(tool)) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineWidth = tool === 'highlight' ? 18 : tool === 'redact' ? 22 : 4;
    ctx.strokeStyle =
      tool === 'highlight'
        ? 'rgba(250, 204, 21, 0.45)'
        : tool === 'redact'
          ? '#0f172a'
          : tool === 'ai_erase'
            ? '#ffffff'
            : '#2f5bea';
    setDrawing(true);
  };

  const moveStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endStroke = () => {
    if (!drawing || !pageId) return;
    setDrawing(false);
    const layerType = tool === 'ai_erase' ? 'layout_edit' : tool;
    store.addAnnotation(pageId, layerType, { stroke: true, ts: Date.now() });
    setToastMsg(`Saved ${tool} stroke non-destructively.`);
  };

  const handleAddOverlayLayer = () => {
    if (!pageId || !textDraft.trim()) return;
    const layerType = tool === 'note' || tool === 'text_box' || tool === 'watermark' || tool === 'anti_theft' ? tool : 'text_box';
    store.addAnnotation(pageId, layerType, { text: textDraft.trim(), opacity: opacity / 100 });
    setToastMsg(`Added ${layerType} layer to page.`);
  };

  return (
    <ProtectedDocumentGate doc={doc}>
    <AppShell title="Markup, Text & Watermarks" onBack={() => router.push(`/app/docs/${docId}`)}>
      <div className="space-y-5 max-w-4xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['brush', 'Pen Brush', PenTool],
              ['highlight', 'Highlighter', Highlighter],
              ['redact', 'Blackout Redact', Shield],
              ['text_box', 'Insert Text', Type],
              ['note', 'Sticky Note', StickyNote],
              ['watermark', 'Watermark', Shield],
              ['anti_theft', 'Anti-Theft Tiled', Shield],
              ['ai_erase', 'AI Erase Marks', Eraser],
            ] as const
          ).map(([id, label, Icon]) => (
            <Button
              key={id}
              size="sm"
              variant={tool === id ? 'primary' : 'secondary'}
              leftIcon={<Icon className="h-3.5 w-3.5" />}
              onClick={() => setTool(id)}
            >
              {label}
            </Button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 relative rounded-lg border border-border bg-surface p-4 flex justify-center">
            <div className="relative inline-block">
              {page && (
                <img src={page.image_data_url} alt="Page markup canvas" className="max-h-[480px] w-auto rounded-sm bg-bg shadow-card" />
              )}
              <canvas
                ref={canvasRef}
                width={595}
                height={842}
                onPointerDown={startStroke}
                onPointerMove={moveStroke}
                onPointerUp={endStroke}
                className="absolute inset-0 h-full w-full touch-none cursor-crosshair"
              />
              {layers
                .filter((l) => l.layer_type === 'anti_theft' || l.layer_type === 'watermark')
                .map((l) => (
                  <div
                    key={l.id}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                    style={{ opacity: Number(l.payload.opacity ?? 0.25) }}
                  >
                    <p className="-rotate-30 text-lg font-bold tracking-widest text-accent-text select-none">
                      {String(l.payload.text ?? '')}
                    </p>
                  </div>
                ))}
            </div>
          </div>

          <div className="space-y-4 rounded-lg border border-border bg-surface p-4">
            <h2 className="text-sm font-semibold text-text">Layer Controls</h2>
            <Input
              label="Text / Watermark / Note Content"
              value={textDraft}
              onChange={(e) => setTextDraft(e.target.value)}
            />
            <SliderControl label="Opacity %" min={10} max={90} value={opacity} onChange={setOpacity} />
            <Button variant="primary" size="md" className="w-full" onClick={handleAddOverlayLayer}>
              Add {tool.replace('_', ' ')} Layer
            </Button>

            <div className="border-t border-border pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-text">Active Layers</span>
                <Badge tone="neutral">{layers.length}</Badge>
              </div>
              {layers.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-sm border border-border bg-bg px-2.5 py-1.5 text-xs">
                  <span className="truncate font-medium text-text">
                    {l.layer_type}: {String(l.payload.text ?? 'Freehand stroke')}
                  </span>
                  <button
                    type="button"
                    aria-label="Delete layer"
                    onClick={() => store.removeAnnotation(l.id)}
                    className="text-danger p-1 hover:bg-danger-soft rounded-sm"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
    </ProtectedDocumentGate>
  );
}

/** S19: Document Markup, Insert Text, Blackout Redaction, Watermarks & AI Erase. */
export default function MarkupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <MarkupInner docId={id} />
    </Suspense>
  );
}
