'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, Sparkles } from 'lucide-react';
import { buildPreviewFilterCss, FILTER_PRESETS, type FilterMode } from '@docscanner/shared';
import { AppShell, ScreenSkeleton } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, FilterCarousel, SliderControl, Toast } from '@/components/ui';

function EnhanceInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { snapshot, store } = useDocScanner();
  const docId = params.get('docId') ?? snapshot.documents[0]?.id;
  const pages = useMemo(() => (docId ? store.getPagesForDocument(docId) : []), [docId, store, snapshot.pages]);
  const firstPage = pages[0];

  const [filterMode, setFilterMode] = useState<FilterMode>(firstPage?.filter_mode ?? 'magic_color');
  const [brightness, setBrightness] = useState(firstPage?.filter_params.brightness ?? 0);
  const [contrast, setContrast] = useState(firstPage?.filter_params.contrast ?? 12);
  const [detail, setDetail] = useState(firstPage?.filter_params.detail ?? 8);
  const [aiFlags, setAiFlags] = useState(
    firstPage?.ai_enhancements ?? {
      remove_creases: false,
      remove_bleed: false,
      remove_fingers: false,
      remove_moire: false,
    },
  );
  const [applyAll, setApplyAll] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  const cssFilter = buildPreviewFilterCss(filterMode, { brightness, contrast, detail });

  const handleSave = () => {
    if (!docId || pages.length === 0) return;
    if (applyAll && pages.length > 1) {
      store.batchUpdatePages(
        docId,
        pages.map((p) => p.id),
        { filter_mode: filterMode, filter_params: { brightness, contrast, detail } },
      );
    } else {
      store.updatePage(pages[0].id, {
        filter_mode: filterMode,
        filter_params: { brightness, contrast, detail },
        ai_enhancements: aiFlags,
      });
    }
    setSavedNotice(true);
    router.push(`/app/docs/${docId}`);
  };

  return (
    <AppShell title="Enhance & Filters" onBack={() => router.back()}>
      <div className="space-y-5 max-w-3xl">
        {savedNotice && <Toast variant="success" message="Enhancement settings saved." />}

        <div className="rounded-lg border border-border bg-camera p-6 flex justify-center">
          {firstPage ? (
            <img
              src={firstPage.image_data_url}
              alt="Enhanced page preview"
              style={{ filter: cssFilter, transform: `rotate(${firstPage.rotation_deg}deg)` }}
              className="max-h-80 w-auto rounded-sm bg-bg shadow-pop transition-all"
            />
          ) : (
            <p className="text-sm text-text-on-dark-muted">No page selected.</p>
          )}
        </div>

        <FilterCarousel
          filters={FILTER_PRESETS.map((f) => ({ id: f.id, label: f.label }))}
          selectedId={filterMode}
          onSelect={(id) => setFilterMode(id as FilterMode)}
        />

        <div className="grid gap-4 md:grid-cols-2 rounded-lg border border-border bg-surface p-4">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-text">Tone & Detail Adjustments</h2>
            <SliderControl label="Brightness" value={brightness} onChange={setBrightness} />
            <SliderControl label="Contrast" value={contrast} onChange={setContrast} />
            <SliderControl label="Detail" value={detail} min={0} max={50} onChange={setDetail} />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent-text" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-text">AI Scan Cleanup</h2>
              <Badge tone="success">Free</Badge>
            </div>
            {(
              [
                ['remove_creases', 'Remove Creases & Stains'],
                ['remove_bleed', 'Suppress Paper Bleed-Through'],
                ['remove_fingers', 'Restore Finger-Covered Corners'],
                ['remove_moire', 'Remove Screen Moiré & Dot Patterns'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-xs text-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiFlags[key]}
                  onChange={(e) => setAiFlags((prev) => ({ ...prev, [key]: e.target.checked }))}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {pages.length > 1 && (
            <label className="inline-flex items-center gap-2 text-sm text-text cursor-pointer">
              <input type="checkbox" checked={applyAll} onChange={(e) => setApplyAll(e.target.checked)} />
              Apply filter to all {pages.length} pages
            </label>
          )}
          <Button variant="primary" size="lg" leftIcon={<Check className="h-4 w-4" />} onClick={handleSave}>
            Save to Document
          </Button>
        </div>
      </div>
    </AppShell>
  );
}

/** S15: 9 Image Enhancement Filters, Parameter Sliders & AI Artifact Cleanup. */
export default function EnhancePage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <EnhanceInner />
    </Suspense>
  );
}
