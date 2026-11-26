'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Check, CreditCard, Shield } from 'lucide-react';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Input, Toast } from '@/components/ui';

const ID_TEMPLATES = [
  { id: 'id_card', label: 'National ID Card (2-Sided A4)' },
  { id: 'passport', label: 'Passport Booklet (A4)' },
  { id: 'driver_license', label: 'Driver License (2-Sided A4)' },
  { id: 'bank_card', label: 'Bank / Insurance Card (A4)' },
] as const;

/** S11: ID Card & Passport Guided 2-Sided Capture onto Single A4 Page. */
export default function IdCardCapturePage() {
  const router = useRouter();
  const { snapshot, store } = useDocScanner();
  const [template, setTemplate] = useState<string>('id_card');
  const [frontCaptured, setFrontCaptured] = useState(false);
  const [backCaptured, setBackCaptured] = useState(false);
  const [addAntiTheft, setAddAntiTheft] = useState(true);
  const [watermarkText, setWatermarkText] = useState('FOR INTERNAL VERIFICATION ONLY');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleBuildA4 = () => {
    const sampleImg = snapshot.pages.find((p) => p.document_id === 'doc-id-03')?.image_data_url ?? snapshot.pages[0]?.image_data_url ?? '';
    const doc = store.createDocument({
      title: `ID_Copy_${template}_${new Date().toISOString().slice(0, 10)}`,
      doc_type: 'id_composite',
      pages: [{ image_data_url: sampleImg, filter_mode: 'enhance' }],
    });
    if (addAntiTheft) {
      const createdPages = store.getPagesForDocument(doc.id);
      if (createdPages[0]) {
        store.addAnnotation(createdPages[0].id, 'anti_theft', { text: watermarkText, opacity: 0.25 });
      }
    }
    setToastMsg('Created 2-sided A4 ID composite.');
    router.push(`/app/docs/${doc.id}`);
  };

  return (
    <AppShell title="ID Card & Passport Mode" onBack={() => router.push('/app/capture')}>
      <div className="space-y-5 max-w-2xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <div className="flex flex-wrap gap-2">
          {ID_TEMPLATES.map((tpl) => (
            <Button
              key={tpl.id}
              size="sm"
              variant={template === tpl.id ? 'primary' : 'secondary'}
              leftIcon={<CreditCard className="h-3.5 w-3.5" />}
              onClick={() => setTemplate(tpl.id)}
            >
              {tpl.label}
            </Button>
          ))}
        </div>

        <div className="rounded-lg border border-border bg-surface p-6 space-y-4 text-center">
          <Badge tone="success">Free in Clone · Aligned 1:1 on A4</Badge>
          <div className="mx-auto max-w-xs rounded-md border border-border bg-bg p-4 shadow-card space-y-3">
            <div className="rounded-sm border border-dashed border-border-input p-4">
              <p className="text-xs font-semibold text-text">Front Side</p>
              <p className="text-xs text-text-muted mt-1">{frontCaptured ? 'Captured & perspective-aligned' : 'Place front of card inside frame'}</p>
              <Button size="sm" className="mt-2" variant={frontCaptured ? 'secondary' : 'primary'} leftIcon={<Camera className="h-3.5 w-3.5" />} onClick={() => setFrontCaptured(true)}>
                {frontCaptured ? 'Retake Front' : 'Capture Front'}
              </Button>
            </div>
            <div className="rounded-sm border border-dashed border-border-input p-4">
              <p className="text-xs font-semibold text-text">Back Side</p>
              <p className="text-xs text-text-muted mt-1">{backCaptured ? 'Captured & aligned' : 'Flip card and capture back'}</p>
              <Button size="sm" className="mt-2" variant={backCaptured ? 'secondary' : 'primary'} leftIcon={<Camera className="h-3.5 w-3.5" />} onClick={() => setBackCaptured(true)}>
                {backCaptured ? 'Retake Back' : 'Capture Back'}
              </Button>
            </div>
          </div>

          <div className="text-left space-y-2 border-t border-border pt-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-text cursor-pointer">
              <input type="checkbox" checked={addAntiTheft} onChange={(e) => setAddAntiTheft(e.target.checked)} />
              <Shield className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
              Add Anti-Theft Watermark Layer
            </label>
            {addAntiTheft && (
              <Input label="Watermark Text" value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} />
            )}
          </div>

          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={!frontCaptured || !backCaptured}
            leftIcon={<Check className="h-4 w-4" />}
            onClick={handleBuildA4}
          >
            Make A4 Composite Now
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
