'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Camera, Check } from 'lucide-react';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Toast } from '@/components/ui';

/** S12: Book Scan Dual-Page A/B Split, Spine Flattening & Auto Page-Turn Capture. */
export default function BookScanPage() {
  const router = useRouter();
  const { snapshot, store } = useDocScanner();
  const [spreads, setSpreads] = useState(0);
  const [autoPageTurn, setAutoPageTurn] = useState(false);
  const [dewarpSpine, setDewarpSpine] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleCaptureSpread = () => {
    setSpreads((s) => s + 1);
    setToastMsg(`Captured spread #${spreads + 1} -> split into Left (A) and Right (B) pages.`);
  };

  const handleFinishBook = () => {
    const sampleImg = snapshot.pages[0]?.image_data_url ?? '';
    const count = Math.max(1, spreads) * 2;
    const doc = store.createDocument({
      title: `Book_Scan_${new Date().toISOString().slice(0, 10)} (${count}p)`,
      doc_type: 'scan',
      pages: Array.from({ length: count }).map(() => ({ image_data_url: sampleImg, filter_mode: 'magic_color' })),
    });
    router.push(`/app/docs/${doc.id}`);
  };

  return (
    <AppShell title="Book Dual-Page Mode" onBack={() => router.push('/app/capture')}>
      <div className="space-y-5 max-w-3xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="success">Unlimited Pages/Day (No 10-Page Cap)</Badge>
          <div className="flex gap-4 text-xs text-text">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={dewarpSpine} onChange={(e) => setDewarpSpine(e.target.checked)} />
              Curve & Finger Removal
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={autoPageTurn} onChange={(e) => setAutoPageTurn(e.target.checked)} />
              Auto Page-Turn Capture
            </label>
          </div>
        </div>

        {/* Landscape A/B Split Viewfinder */}
        <div className="rounded-lg border border-border bg-camera p-6 text-text-on-dark">
          <div className="grid grid-cols-2 border-2 border-accent rounded-md min-h-[240px] relative">
            <div className="flex flex-col items-center justify-center border-r-2 border-dashed border-accent p-4 text-center">
              <BookOpen className="h-6 w-6 text-accent mb-2" aria-hidden="true" />
              <span className="text-sm font-bold">Zone A · Left Page</span>
              <span className="text-xs text-text-on-dark-muted">Align outer edge & spine line</span>
            </div>
            <div className="flex flex-col items-center justify-center p-4 text-center">
              <BookOpen className="h-6 w-6 text-accent mb-2" aria-hidden="true" />
              <span className="text-sm font-bold">Zone B · Right Page</span>
              <span className="text-xs text-text-on-dark-muted">Auto-splits into 2 clean pages</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="primary" size="lg" leftIcon={<Camera className="h-4 w-4" />} onClick={handleCaptureSpread}>
            Capture Spread ({spreads} spreads = {spreads * 2} pages)
          </Button>
          <Button variant="secondary" size="lg" leftIcon={<Check className="h-4 w-4" />} onClick={handleFinishBook}>
            Compile Split Pages
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
