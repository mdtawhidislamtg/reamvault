'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, LayoutGrid } from 'lucide-react';
import { AppShell, ScreenSkeleton } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Toast } from '@/components/ui';

function CollageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { snapshot, store } = useDocScanner();
  const docId = params.get('docId') ?? snapshot.documents[0]?.id;
  const pages = docId ? store.getPagesForDocument(docId) : snapshot.pages.slice(0, 2);

  const [layout, setLayout] = useState<'a4_1x2' | 'a4_2x2' | 'long_image'>('a4_1x2');
  const [spacing, setSpacing] = useState(16);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleSave = () => {
    const firstImg = pages[0]?.image_data_url ?? snapshot.pages[0]?.image_data_url ?? '';
    const created = store.createDocument({
      title: `${layout === 'long_image' ? 'Long_Image' : 'Collage_A4'}_${new Date().toISOString().slice(0, 10)}`,
      doc_type: 'collage',
      pages: [{ image_data_url: firstImg }],
    });
    setToastMsg(`Generated ${layout} document.`);
    router.push(`/app/docs/${created.id}`);
  };

  return (
    <AppShell title="Collage / Jigsaw & Long Image" onBack={() => router.back()}>
      <div className="space-y-5 max-w-3xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['a4_1x2', '1x2 on A4 (ID / 2 Pages)'],
                ['a4_2x2', '2x2 Grid on A4'],
                ['long_image', 'Vertical Long Image'],
              ] as const
            ).map(([id, label]) => (
              <Button
                key={id}
                size="sm"
                variant={layout === id ? 'primary' : 'secondary'}
                leftIcon={<LayoutGrid className="h-3.5 w-3.5" />}
                onClick={() => setLayout(id)}
              >
                {label}
              </Button>
            ))}
          </div>
          <Badge tone="success">Free Collage & Long Image</Badge>
        </div>

        <label className="block max-w-xs text-xs space-y-1">
          <span className="font-medium text-text">Border Spacing ({spacing}px)</span>
          <input
            type="range"
            min={0}
            max={40}
            value={spacing}
            onChange={(e) => setSpacing(Number(e.target.value))}
            className="w-full accent-accent"
          />
        </label>

        <div className="rounded-lg border border-border bg-surface p-6 flex justify-center">
          <div
            style={{ gap: `${spacing}px` }}
            className={
              layout === 'a4_2x2'
                ? 'grid grid-cols-2 max-w-md bg-bg p-4 rounded-sm border border-border shadow-card'
                : 'flex flex-col max-w-sm bg-bg p-4 rounded-sm border border-border shadow-card'
            }
          >
            {(pages.length > 0 ? pages : snapshot.pages.slice(0, 2)).map((pg, idx) => (
              <img
                key={`${pg.id}-${idx}`}
                src={pg.image_data_url}
                alt={`Collage item ${idx + 1}`}
                className="w-full h-36 object-contain border border-border"
              />
            ))}
          </div>
        </div>

        <Button variant="primary" size="lg" leftIcon={<Check className="h-4 w-4" />} onClick={handleSave}>
          Save {layout === 'long_image' ? 'Long Image' : 'A4 Collage'} to Library
        </Button>
      </div>
    </AppShell>
  );
}

/** S21: Collage / Jigsaw A4 Layout & Vertical Long Image Stitcher. */
export default function CollagePage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <CollageInner />
    </Suspense>
  );
}
