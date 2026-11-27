'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CloudOff, ShieldCheck } from 'lucide-react';
import { Badge, Button, Input, PasswordField, Toast } from '@/components/ui';
import { useReamVault } from '@/components/app/store-provider';

/** S02: Mobile Auth & Local-Only Onboarding wired to /api/auth/login. */
export default function MobileAuthPage() {
  const router = useRouter();
  const { snapshot, store, setOffline } = useReamVault();
  const [email, setEmail] = useState(snapshot.user.email);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Invalid credentials');
      store.updatePreferences({ default_email_self: email });
      setOffline(false);
      router.push('/app');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-5 rounded-lg border border-border bg-surface-elevated p-6 shadow-card">
        <Badge tone="success">Zero Paywalls · Local-First Ready</Badge>
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-text flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-accent-text" aria-hidden="true" />
            ReamVault Mobile Vault
          </h1>
          <p className="text-sm text-text-muted">
            Sign in (demo: demo-password-123) or keep scanning privately offline on this device.
          </p>
        </div>

        {error && <Toast variant="error" message={error} onDismiss={() => setError(null)} />}

        <form onSubmit={handleSignIn} className="space-y-3">
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <PasswordField label="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
            Sign In & Enable Cloud Sync
          </Button>
        </form>

        <Button
          variant="secondary"
          size="md"
          className="w-full"
          leftIcon={<CloudOff className="h-4 w-4" />}
          onClick={() => {
            setOffline(true);
            router.push('/app');
          }}
        >
          Continue Offline / Local Only
        </Button>
      </div>
    </main>
  );
}
