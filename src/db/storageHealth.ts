export interface StorageHealth {
  persisted: boolean | null;
  usageBytes: number | null;
  quotaBytes: number | null;
}

export async function getStorageHealth(): Promise<StorageHealth> {
  const s = typeof navigator !== 'undefined' ? navigator.storage : undefined;
  let persisted: boolean | null = null;
  let usageBytes: number | null = null;
  let quotaBytes: number | null = null;
  try {
    persisted = s?.persisted ? await s.persisted() : null;
    const e = s?.estimate ? await s.estimate() : undefined;
    usageBytes = e?.usage ?? null;
    quotaBytes = e?.quota ?? null;
  } catch {
    /* unsupported */
  }
  return { persisted, usageBytes, quotaBytes };
}

export function isQuotaError(e: unknown): boolean {
  const x = e as { name?: string; inner?: { name?: string } } | null;
  return x?.name === 'QuotaExceededError' || x?.inner?.name === 'QuotaExceededError';
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** Days since last backup; null if never. */
export function backupAgeDays(lastBackupAt: string | undefined, now = new Date()): number | null {
  if (!lastBackupAt) return null;
  return Math.floor((now.getTime() - new Date(lastBackupAt).getTime()) / 86_400_000);
}
