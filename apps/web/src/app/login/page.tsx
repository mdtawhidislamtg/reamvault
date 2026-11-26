'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, QrCode, ShieldCheck } from 'lucide-react';
import { Badge, Button, Input, PasswordField, Toast } from '@/components/ui';
import { useDocScanner } from '@/components/app/store-provider';

/** S27: Web Sign-In & Registration with local workspace continuation. */
export default function WebLoginPage() {
  const router = useRouter();
  const { snapshot, store } = useDocScanner();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState(snapshot.user.email);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || password.length < 4) {
      setError('Enter a valid email and a password of at least 4 characters.');
      return;
    }
    setError(null);
    setLoading(true);
    setTimeout(() => {
      store.updatePreferences({ default_email_self: email });
      setLoading(false);
      router.push('/dashboard');
    }, 150);
  };

  return (
    <main className="min-h-screen bg-surface flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface-elevated p-6 shadow-pop space-y-5">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Home
          </Link>
          <Badge tone="accent">Own Auth & Cloud</Badge>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2 text-text">
            <ShieldCheck className="h-5 w-5 text-accent-text" aria-hidden="true" />
            <h1 className="text-lg font-bold">
              {mode === 'signin' ? 'Sign in to DocScanner Web' : 'Create Workspace Account'}
            </h1>
          </div>
          <p className="text-sm text-text-muted">
            Sync scans across your Android device and browser with full encryption.
          </p>
        </div>

        {error && <Toast variant="error" message={error} onDismiss={() => setError(null)} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.local"
            required
          />
          <PasswordField
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
            {mode === 'signin' ? 'Sign In to Dashboard' : 'Create Free Account'}
          </Button>
        </form>

        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <Button variant="secondary" size="md" leftIcon={<QrCode className="h-4 w-4" />} onClick={() => router.push('/dashboard')}>
            Continue with Local Demo Session
          </Button>
          <button
            type="button"
            onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
            className="text-xs font-medium text-accent-text hover:underline text-center py-1"
          >
            {mode === 'signin' ? 'Need an account? Register free' : 'Already have an account? Sign in'}
          </button>
        </div>
      </div>
    </main>
  );
}
