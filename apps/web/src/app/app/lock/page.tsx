'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Fingerprint, Lock, ShieldCheck } from 'lucide-react';
import { Button, PasswordField, Toast } from '@/components/ui';
import { useDocScanner } from '@/components/app/store-provider';

/** S01: App Lock / Splash screen protecting local library with PIN or Biometric unlock. */
export default function AppLockPage() {
  const router = useRouter();
  const { snapshot } = useDocScanner();
  const [pin, setPin] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const expectedPin = snapshot.user.app_lock_pin ?? '2468';

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === expectedPin) {
      setError(null);
      router.push('/app');
    } else {
      setAttempts((a) => a + 1);
      setError(`Incorrect PIN. Hint for demo: ${expectedPin}`);
    }
  };

  return (
    <main className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg border border-border bg-surface-elevated p-6 shadow-pop text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-pill bg-accent-soft text-accent-text">
          <Lock className="h-7 w-7" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-text">Workspace Locked</h1>
          <p className="mt-1 text-sm text-text-muted">
            Enter your App Lock PIN or use device biometrics to view saved documents.
          </p>
        </div>

        {error && <Toast variant="error" message={error} onDismiss={() => setError(null)} />}
        {attempts >= 3 && (
          <Toast variant="warning" message="Multiple failed attempts — verify carefully before retrying." />
        )}

        <form onSubmit={handleUnlock} className="space-y-4 text-left">
          <PasswordField
            label="Security PIN"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="4-digit PIN (default 2468)"
          />
          <Button type="submit" variant="primary" size="lg" className="w-full" leftIcon={<ShieldCheck className="h-4 w-4" />}>
            Unlock Workspace
          </Button>
        </form>

        <Button
          variant="secondary"
          size="md"
          className="w-full"
          leftIcon={<Fingerprint className="h-4 w-4" />}
          onClick={() => router.push('/app')}
        >
          Use Biometric Unlock
        </Button>
      </div>
    </main>
  );
}
