'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { createSeedBundle, DocScannerStore, type AppSeedBundle } from '@docscanner/shared';

export type ScreenPreviewState = 'normal' | 'empty' | 'loading' | 'error' | 'no-permission';

interface StoreContextValue {
  store: DocScannerStore;
  snapshot: AppSeedBundle;
  offline: boolean;
  setOffline: (next: boolean) => void;
  previewState: ScreenPreviewState;
  setPreviewState: (next: ScreenPreviewState) => void;
  resetWorkspace: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const STORAGE_KEY = 'docscanner_workspace_v1';
const OFFLINE_KEY = 'docscanner_offline_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [store] = useState(() => new DocScannerStore(createSeedBundle()));
  const [snapshot, setSnapshot] = useState<AppSeedBundle>(() => store.getSnapshot());
  const [offline, setOfflineState] = useState(false);
  const [previewState, setPreviewState] = useState<ScreenPreviewState>('normal');

  useEffect(() => {
    try {
      const st = new URLSearchParams(window.location.search).get('state');
      if (st === 'empty' || st === 'loading' || st === 'error' || st === 'no-permission') {
        setPreviewState(st);
      } else {
        setPreviewState('normal');
      }
    } catch {
      setPreviewState('normal');
    }
  }, [pathname]);

  const setOffline = (next: boolean) => {
    setOfflineState(next);
    try {
      window.localStorage.setItem(OFFLINE_KEY, next ? '1' : '0');
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const st = params.get('state');
      if (st === 'empty' || st === 'loading' || st === 'error' || st === 'no-permission') {
        setPreviewState(st);
      }
      const savedOffline = window.localStorage.getItem(OFFLINE_KEY);
      if (savedOffline === '1') {
        setOfflineState(true);
      }
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AppSeedBundle;
        if (parsed && parsed.user && Array.isArray(parsed.documents)) {
          Object.assign(store.getSnapshot(), parsed);
          setSnapshot({ ...parsed });
        }
      }
    } catch {
      // Ignore corrupt localStorage
    }

    // Silent session hydration (returns HTTP 200 even when unauthenticated to avoid 401 console spam)
    fetch('/api/auth/session')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { authenticated?: boolean; user?: { email: string; display_name: string; default_email_self?: string; storage_used_bytes: number } | null } | null) => {
        if (data?.authenticated && data?.user) {
          store.updatePreferences({ default_email_self: data.user.default_email_self ?? data.user.email });
        }
      })
      .catch(() => null);

    const unsub = store.subscribe(() => {
      const next = store.getSnapshot();
      setSnapshot(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
    });
    return unsub;
  }, [store]);

  const resetWorkspace = () => {
    const fresh = createSeedBundle();
    Object.assign(store.getSnapshot(), fresh);
    setSnapshot(fresh);
    setPreviewState('normal');
    setOfflineState(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(OFFLINE_KEY);
    } catch {
      // Ignore
    }
  };

  const value = useMemo(
    () => ({ store, snapshot, offline, setOffline, previewState, setPreviewState, resetWorkspace }),
    [store, snapshot, offline, previewState],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useDocScanner(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useDocScanner must be used inside StoreProvider');
  return ctx;
}
