import { useCallback, useEffect, useRef, useState } from 'react';
import { updateSettings } from '../db/repo';
import type { CloudAccount } from '../db/schema';
import { forcePush, restoreCopy, syncOnce, type CloudCopy } from '../lib/cloudSync';

/** Runs the account sync in the background (launch, return to app, every 3 min, on hide). */
export function useCloudSync(account: CloudAccount | undefined) {
  const [conflict, setConflict] = useState<CloudCopy | null>(null);
  const [status, setStatus] = useState<'idle' | 'busy' | 'error' | 'signed-out'>('idle');
  const busy = useRef(false);
  const acc = useRef(account);
  acc.current = account;

  const run = useCallback(async () => {
    const a = acc.current;
    if (!a || busy.current) return;
    busy.current = true;
    setStatus('busy');
    try {
      const r = await syncOnce(a);
      if (r.kind === 'conflict') setConflict(r.copy);
      else if (r.kind === 'signed-out') {
        setStatus('signed-out');
        return;
      }
      setStatus(r.kind === 'error' ? 'error' : 'idle');
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    if (!account?.userId) return;
    const visible = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) void run();
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden' && navigator.onLine) void run();
    };
    visible();
    const t = window.setInterval(visible, 3 * 60_000);
    document.addEventListener('visibilitychange', visible);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('online', visible);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', visible);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('online', visible);
    };
  }, [account?.userId, run]);

  const useCloud = async () => {
    if (!account || !conflict) return;
    await restoreCopy(account, conflict);
    setConflict(null);
  };
  const keepPhone = async () => {
    if (!account) return;
    await forcePush(account);
    setConflict(null);
  };
  const signOut = async () => {
    setConflict(null);
    await updateSettings({ account: undefined });
  };
  return { conflict, status, run, useCloud, keepPhone, signOut };
}
