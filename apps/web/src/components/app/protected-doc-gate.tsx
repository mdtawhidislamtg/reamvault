'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import type { DocumentRecord } from '@docscanner/shared';
import { AppShell } from '@/components/app/app-shell';
import { Button, PasswordField } from '@/components/ui';

export function markDocumentUnlockedInSession(docId: string): void {
  try {
    window.sessionStorage.setItem(`docscanner_unlocked_${docId}`, '1');
  } catch {
    // ignore storage limits
  }
}

/**
 * Shared password gate guarding every sensitive/locked document screen and sub-route
 * (S16, S17, S18, S19, S20, S22, S24, S29) against direct deep-link bypass.
 */
export function ProtectedDocumentGate({
  doc,
  children,
}: {
  doc?: DocumentRecord;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const storageKey = doc ? `docscanner_unlocked_${doc.id}` : '';
  const [unlocked, setUnlocked] = useState(!doc?.is_password_protected);
  const [pwdAttempt, setPwdAttempt] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);

  useEffect(() => {
    if (!doc) return;
    if (!doc.is_password_protected) {
      setUnlocked(true);
      return;
    }
    try {
      const remembered = window.sessionStorage.getItem(storageKey) === '1';
      setUnlocked(remembered);
    } catch {
      setUnlocked(false);
    }
  }, [doc, storageKey]);

  if (!doc || !doc.is_password_protected || unlocked) {
    return <>{children}</>;
  }

  return (
    <AppShell title={doc.title} onBack={() => router.push('/app')}>
      <div className="mx-auto max-w-sm rounded-lg border border-border bg-surface-elevated p-6 shadow-card space-y-4">
        <div className="flex items-center gap-2 text-text">
          <Lock className="h-5 w-5 text-accent-text" aria-hidden="true" />
          <h2 className="text-base font-semibold">Protected Document</h2>
        </div>
        <p className="text-xs text-text-muted">
          Enter the document password to access pages, OCR, PDF export, or share actions (seed demo: demo-password).
        </p>
        <PasswordField
          label="Access Password"
          value={pwdAttempt}
          onChange={(e) => setPwdAttempt(e.target.value)}
          error={pwdError ?? undefined}
        />
        <Button
          variant="primary"
          className="w-full"
          onClick={() => {
            if (pwdAttempt === (doc.pdf_password ?? 'demo-password')) {
              markDocumentUnlockedInSession(doc.id);
              setUnlocked(true);
              setPwdError(null);
            } else {
              setPwdError('Incorrect document password.');
            }
          }}
        >
          Unlock Document
        </Button>
      </div>
    </AppShell>
  );
}
