'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Maximize2, RotateCcw, RotateCw, Wand2 } from 'lucide-react';
import { AppShell, ScreenSkeleton } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, CameraQuadOverlay, type QuadPoint } from '@/components/ui';

function CropInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { snapshot, store } = useDocScanner();
  const docId = params.get('docId') ?? snapshot.documents[0]?.id;
  const pages = useMemo(() => (docId ? store.getPagesForDocument(docId) : []), [docId, store, snapshot.pages]);
  const [activeIdx, setActiveIdx] = useState(0);
  const currentPage = pages[activeIdx];

  const [quad, setQuad] = useState<[QuadPoint, QuadPoint, QuadPoint, QuadPoint]>(() => {
    if (currentPage) {
      return currentPage.crop_quad.map((pt) => ({ x: pt.x * 100, y: pt.y * 100 })) as [
        QuadPoint,
        QuadPoint,
        QuadPoint,
        QuadPoint,
      ];
    }
    return [
      { x: 6, y: 6 },
      { x: 94, y: 6 },
      { x: 94, y: 94 },
      { x: 6, y: 94 },
    ];
  });

  const handleRotate = (delta: 90 | -90) => {
    if (!currentPage) return;
    const next = (((currentPage.rotation_deg + delta) % 360) + 360) % 360 as 0 | 90 | 180 | 270;
    store.updatePage(currentPage.id, { rotation_deg: next });
  };

  const handleSaveAndNext = () => {
    if (!currentPage || !docId) return;
    store.updatePage(currentPage.id, {
      crop_quad: quad.map((p) => ({ x: p.x / 100, y: p.y / 100 })) as typeof currentPage.crop_quad,
    });
    router.push(`/app/enhance?docId=${docId}`);
  };

  return (
    <AppShell title="Crop & Perspective" onBack={() => router.back()}>
      <div className="space-y-5 max-w-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="accent">
            Page {activeIdx + 1} of {Math.max(1, pages.length)} · Drag or Arrow-Nudge Corners
          </Badge>
          {pages.length > 1 && (
            <div className="flex gap-1.5">
              {pages.map((p, idx) => (
                <Button
                  key={p.id}
                  size="sm"
                  variant={idx === activeIdx ? 'primary' : 'secondary'}
                  onClick={() => setActiveIdx(idx)}
                >
                  P{idx + 1}
                </Button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6 rounded-lg border border-border bg-surface p-6">
          <div style={{ transform: `rotate(${currentPage?.rotation_deg ?? 0}deg)` }} className="transition-transform">
            <CameraQuadOverlay points={quad} onChange={setQuad} />
          </div>

          <div className="flex-1 space-y-3 w-full">
            <h2 className="text-sm font-semibold text-text">Geometry Controls</h2>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Wand2 className="h-4 w-4" />}
                onClick={() =>
                  setQuad([
                    { x: 5, y: 5 },
                    { x: 95, y: 5 },
                    { x: 95, y: 95 },
                    { x: 5, y: 95 },
                  ])
                }
              >
                Auto-Fit
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Maximize2 className="h-4 w-4" />}
                onClick={() =>
                  setQuad([
                    { x: 0, y: 0 },
                    { x: 100, y: 0 },
                    { x: 100, y: 100 },
                    { x: 0, y: 100 },
                  ])
                }
              >
                Full Image
              </Button>
              <Button variant="secondary" size="sm" leftIcon={<RotateCcw className="h-4 w-4" />} onClick={() => handleRotate(-90)}>
                Rotate Left
              </Button>
              <Button variant="secondary" size="sm" leftIcon={<RotateCw className="h-4 w-4" />} onClick={() => handleRotate(90)}>
                Rotate Right
              </Button>
            </div>
            {pages.length > 1 && docId && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  store.batchUpdatePages(
                    docId,
                    pages.map((p) => p.id),
                    { rotation_deg: 0 },
                  )
                }
              >
                Batch Reset Rotation
              </Button>
            )}
          </div>
        </div>

        <Button
          variant="primary"
          size="lg"
          className="w-full"
          rightIcon={<ArrowRight className="h-4 w-4" />}
          onClick={handleSaveAndNext}
        >
          Apply Crop & Enhance Filters
        </Button>
      </div>
    </AppShell>
  );
}

/** S14: Interactive 4-Corner Perspective Crop & Page Rotation Screen. */
export default function CropPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <CropInner />
    </Suspense>
  );
}
