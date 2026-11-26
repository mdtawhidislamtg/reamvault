'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { HardDrive, HelpCircle, Lock, LogOut, Monitor, RefreshCw, Shield, Trash2, UserX } from 'lucide-react';
import { FILTER_PRESETS, type FilterMode, type PageSize } from '@docscanner/shared';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Input, Modal, Toast } from '@/components/ui';

/** S08: Me / Profile, Sync Settings, Scan Defaults, App Lock, Sign Out Everywhere & Account Deletion. */
export default function MeAndSettingsPage() {
  const router = useRouter();
  const { snapshot, store, resetWorkspace } = useDocScanner();
  const user = snapshot.user;
  const prefs = user.preferences;

  const [emailSelf, setEmailSelf] = useState(user.default_email_self ?? user.email);
  const [namingTemplate, setNamingTemplate] = useState(prefs.naming_template);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [sessions, setSessions] = useState<Array<{ id: string; created_at: string; expires_at: string; is_current: boolean }>>([]);
  const [sessionsAuthenticated, setSessionsAuthenticated] = useState(false);

  const loadSessions = async () => {
    try {
      const check = (await fetch('/api/auth/session').then((r) => r.json())) as { authenticated?: boolean };
      if (!check.authenticated) {
        setSessionsAuthenticated(false);
        setSessions([]);
        return;
      }
      setSessionsAuthenticated(true);
      const res = await fetch('/api/auth/sessions');
      if (res.ok) {
        const data = (await res.json()) as {
          sessions?: Array<{ id: string; created_at: string; expires_at: string; is_current: boolean }>;
        };
        setSessions(data.sessions ?? []);
      }
    } catch {
      // Offline or unavailable
    }
  };

  useEffect(() => {
    void loadSessions();
  }, []);

  const handleSavePrefs = async () => {
    store.updatePreferences({ default_email_self: emailSelf, naming_template: namingTemplate });
    await fetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ default_email_self: emailSelf, preferences: { ...prefs, naming_template: namingTemplate } }),
    }).catch(() => null);
    setToastMsg('Preferences saved.');
  };

  const handleRevokeSession = async (sessionId: string) => {
    const res = await fetch(`/api/auth/sessions?id=${encodeURIComponent(sessionId)}`, { method: 'DELETE' }).catch(() => null);
    if (res?.ok) {
      const data = (await res.json()) as { revoked_current?: boolean };
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (data.revoked_current) {
        setSessionsAuthenticated(false);
        setSessions([]);
      }
      setToastMsg(data.revoked_current ? 'Current session signed out.' : 'Session revoked.');
    }
  };

  const handleLogoutAll = async () => {
    await fetch('/api/auth/logout-all', { method: 'POST' }).catch(() => null);
    setSessions([]);
    setSessionsAuthenticated(false);
    setToastMsg('Signed out from all active sessions.');
  };

  const handleDeleteAccount = async () => {
    await fetch('/api/me', { method: 'DELETE' }).catch(() => null);
    resetWorkspace();
    setDeleteConfirmOpen(false);
    router.push('/');
  };

  return (
    <AppShell title="Me & Settings">
      <div className="space-y-6 max-w-3xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <section className="rounded-lg border border-border bg-surface p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-text">{user.display_name}</h2>
            <p className="text-xs text-text-muted">{user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="success">
              <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
              Used: {(user.storage_used_bytes / 1024 / 1024).toFixed(2)} MB / Unlimited
            </Badge>
            <Link href="/app/auth">
              <Button size="sm" variant="secondary">Account</Button>
            </Link>
          </div>
        </section>

        <section className="rounded-lg border border-border bg-surface p-4 space-y-4">
          <h2 className="text-sm font-semibold text-text">Sync & Document Scan Settings</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs space-y-1">
              <span className="font-medium text-text">Default Enhancement Filter</span>
              <select
                value={prefs.default_filter}
                onChange={(e) => {
                  store.updatePreferences({ default_filter: e.target.value as FilterMode });
                  setToastMsg('Updated default scan filter.');
                }}
                className="w-full h-9 rounded-md border border-border-input bg-bg px-2.5 text-sm text-text"
              >
                {FILTER_PRESETS.map((f) => (
                  <option key={f.id} value={f.id}>{f.label}</option>
                ))}
              </select>
            </label>

            <label className="block text-xs space-y-1">
              <span className="font-medium text-text">Default PDF Page Size</span>
              <select
                value={prefs.default_page_size}
                onChange={(e) => {
                  store.updatePreferences({ default_page_size: e.target.value as PageSize });
                  setToastMsg('Updated default PDF page size.');
                }}
                className="w-full h-9 rounded-md border border-border-input bg-bg px-2.5 text-sm text-text"
              >
                {(['A4', 'Letter', 'Legal', 'A3', 'A5'] as const).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Default 'Email to Myself' Address" value={emailSelf} onChange={(e) => setEmailSelf(e.target.value)} />
            <Input label="Self-Defined Naming Template" value={namingTemplate} onChange={(e) => setNamingTemplate(e.target.value)} />
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-text">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.wifi_only_sync}
                onChange={(e) => store.updatePreferences({ wifi_only_sync: e.target.checked })}
              />
              Sync over Wi-Fi only
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.capture_hd}
                onChange={(e) => store.updatePreferences({ capture_hd: e.target.checked })}
              />
              HD Capture default
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.auto_crop}
                onChange={(e) => store.updatePreferences({ auto_crop: e.target.checked })}
              />
              Auto-crop edges
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="primary" onClick={handleSavePrefs}>Save Settings</Button>
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => {
                store.flushSyncQueue();
                setToastMsg('Synced queued changes.');
              }}
            >
              Sync Now
            </Button>
          </div>
        </section>

        <section className="rounded-lg border border-border bg-surface p-4 space-y-3">
          <h2 className="text-sm font-semibold text-text flex items-center gap-2">
            <Shield className="h-4 w-4 text-accent-text" aria-hidden="true" />
            Security, Sessions & Account Deletion
          </h2>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={user.app_lock_enabled ? 'primary' : 'secondary'}
              leftIcon={<Lock className="h-3.5 w-3.5" />}
              onClick={() => {
                store.updatePreferences({ app_lock_enabled: !user.app_lock_enabled });
                setToastMsg(user.app_lock_enabled ? 'App Lock disabled.' : 'App Lock enabled (PIN: 2468).');
              }}
            >
              {user.app_lock_enabled ? 'App Lock: Enabled' : 'Enable App Lock'}
            </Button>
            <Link href="/app/lock">
              <Button size="sm" variant="secondary">Test Lock Screen</Button>
            </Link>
            <Link href="/app/trash">
              <Button size="sm" variant="secondary" leftIcon={<Trash2 className="h-3.5 w-3.5" />}>
                Open Recycle Bin
              </Button>
            </Link>
            <Button size="sm" variant="secondary" leftIcon={<LogOut className="h-3.5 w-3.5" />} onClick={handleLogoutAll}>
              Sign Out Everywhere
            </Button>
            <Button size="sm" variant="danger" leftIcon={<UserX className="h-3.5 w-3.5" />} onClick={() => setDeleteConfirmOpen(true)}>
              Delete Account
            </Button>
          </div>
          <div className="pt-2 border-t border-border space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                Active Sessions
              </h3>
              {sessionsAuthenticated && (
                <Button size="sm" variant="ghost" onClick={() => void loadSessions()}>
                  Refresh
                </Button>
              )}
            </div>
            {!sessionsAuthenticated ? (
              <p className="text-xs text-text-muted">
                Sign in via <Link href="/app/auth" className="underline text-accent-text">Account</Link> to inspect and revoke active server sessions.
              </p>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-text-muted">No active sessions found.</p>
            ) : (
              <ul className="space-y-2">
                {sessions.map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-bg px-3 py-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-medium text-text">{s.id}</span>
                        {s.is_current && <Badge tone="success">Current Device</Badge>}
                      </div>
                      <p className="text-text-muted">
                        Started {new Date(s.created_at).toLocaleDateString()} · Expires {new Date(s.expires_at).toLocaleDateString()}
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => void handleRevokeSession(s.id)}>
                      Revoke
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="text-xs text-text-muted flex items-center gap-1.5 pt-1">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <Link href="/privacy" className="underline text-accent-text">Privacy Policy & Data Processors</Link>
          </p>
        </section>
      </div>

      <Modal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete Account Permanently?"
        description="Removes your user record, folders, documents, OCR history, and uploaded blobs."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleDeleteAccount}>Delete Everything</Button>
          </>
        }
      >
        <p className="text-sm text-text-muted">This action permanently deletes your backend account and clears local workspace state.</p>
      </Modal>
    </AppShell>
  );
}
