'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Mail, QrCode, ShieldCheck } from 'lucide-react';
import { Badge, Button, Input, PasswordField, Toast } from '@/components/ui';
import { useDocScanner } from '@/components/app/store-provider';

/** S27: Web Sign-In, Sign-Up, Magic Link & Password Reset backed by /api/auth/*. */
export default function WebLoginPage() {
  const router = useRouter();
  const { snapshot, store } = useDocScanner();
  const [mode, setMode] = useState<'signin' | 'signup' | 'magic'>('signin');
  const [email, setEmail] = useState(snapshot.user.email);
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('Workspace User');
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      if (mode === 'magic') {
        const res = await fetch('/api/auth/magic-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = (await res.json()) as { sent?: boolean; error?: string; magic_token_dev_preview?: string };
        if (!res.ok) throw new Error(data.error || 'Failed to send magic link');
        setInfo(
          data.magic_token_dev_preview
            ? `Magic link queued (dev token: ${data.magic_token_dev_preview})`
            : 'Check your inbox for a one-time sign-in link.',
        );
        return;
      }

      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload =
        mode === 'signup'
          ? { email, password, display_name: displayName }
          : { email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Authentication failed');
      store.updatePreferences({ default_email_self: email });
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-surface flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface-elevated p-6 shadow-pop space-y-5">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Home
          </Link>
          <Badge tone="accent">HttpOnly Session Auth</Badge>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2 text-text">
            <ShieldCheck className="h-5 w-5 text-accent-text" aria-hidden="true" />
            <h1 className="text-lg font-bold">
              {mode === 'signin'
                ? 'Sign in to DocScanner Web'
                : mode === 'signup'
                  ? 'Create Workspace Account'
                  : 'Sign In via Magic Link'}
            </h1>
          </div>
          <p className="text-sm text-text-muted">
            Demo account: workspace@docscanner.local / demo-password-123
          </p>
        </div>

        {error && <Toast variant="error" message={error} onDismiss={() => setError(null)} />}
        {info && <Toast variant="success" message={info} onDismiss={() => setInfo(null)} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <Input
              label="Display Name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          )}
          <Input
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.local"
            required
          />
          {mode !== 'magic' && (
            <PasswordField
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              required
            />
          )}
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
            {mode === 'signin' ? 'Sign In to Dashboard' : mode === 'signup' ? 'Create Free Account' : 'Send Magic Link'}
          </Button>
        </form>

        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Mail className="h-4 w-4" />}
            onClick={() => setMode(mode === 'magic' ? 'signin' : 'magic')}
          >
            {mode === 'magic' ? 'Use Password Instead' : 'Sign In with Magic Link'}
          </Button>
          <Button variant="ghost" size="sm" leftIcon={<QrCode className="h-4 w-4" />} onClick={() => router.push('/dashboard')}>
            Continue in Local Demo Mode
          </Button>
          <button
            type="button"
            onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}
            className="text-xs font-medium text-accent-text hover:underline text-center py-1"
          >
            {mode === 'signup' ? 'Already have an account? Sign in' : 'Need an account? Register free'}
          </button>
        </div>
      </div>
    </main>
  );
}
