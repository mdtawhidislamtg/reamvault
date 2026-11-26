'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { HardDrive, HelpCircle, Lock, RefreshCw, Shield, Trash2 } from 'lucide-react';
import { FILTER_PRESETS, type FilterMode, type PageSize } from '@docscanner/shared';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, Input, Toast } from '@/components/ui';

/** S08: Me / Profile, Sync Settings, Scan Defaults, App Lock, Cache & Help/FAQ. */
export default function MeAndSettingsPage() {
  const { snapshot, store, resetWorkspace } = useDocScanner();
  const user = snapshot.user;
  const prefs = user.preferences;

  const [emailSelf, setEmailSelf] = useState(user.default_email_self ?? user.email);
  const [namingTemplate, setNamingTemplate] = useState(prefs.naming_template);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  return (
    <AppShell title="Me & Settings">
      <div className="space-y-6 max-w-3xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        {/* Profile & Own Storage */}
        <section className="rounded-lg border border-border bg-surface p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-text">{user.display_name}</h2>
            <p className="text-xs text-text-muted">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="success">
              <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
              Used: {(user.storage_used_bytes / 1024 / 1024).toFixed(2)} MB / Unlimited (Own Storage)
            </Badge>
            <Link href="/app/auth">
              <Button size="sm" variant="secondary">Account</Button>
            </Link>
          </div>
        </section>

        {/* Sync & Capture Defaults */}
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
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                store.updatePreferences({ default_email_self: emailSelf, naming_template: namingTemplate });
                setToastMsg('Preferences saved.');
              }}
            >
              Save Settings
            </Button>
            <Button size="sm" variant="secondary" leftIcon={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => { store.flushSyncQueue(); setToastMsg('Synced queued changes.'); }}>
              Sync Now
            </Button>
          </div>
        </section>

        {/* Security & Storage */}
        <section className="rounded-lg border border-border bg-surface p-4 space-y-3">
          <h2 className="text-sm font-semibold text-text flex items-center gap-2">
            <Shield className="h-4 w-4 text-accent-text" aria-hidden="true" />
            Security, Recycle Bin & Cache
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
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                resetWorkspace();
                setToastMsg('Local cache cleared and demo seed restored.');
              }}
            >
              Clear Local Cache & Reset Demo
            </Button>
          </div>
          <p className="text-xs text-text-muted flex items-center gap-1.5 pt-1">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            All features unlocked in this clean-room workspace (full HD PDF, unlimited OCR, e-signatures, cloud sync).
          </p>
        </section>
      </div>
    </AppShell>
  );
}
