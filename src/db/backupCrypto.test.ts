import { describe, expect, it } from 'vitest';
import { decryptBackup, encryptBackup, isEncryptedBackup } from './backupCrypto';
import { backupAgeDays, formatBytes, isQuotaError } from './storageHealth';

describe('backupCrypto', () => {
  it('round-trips with the right password', async () => {
    const json = JSON.stringify({ a: 'مرحبا', n: [1, 2, 3] });
    const enc = await encryptBackup(json, 'secret12');
    expect(isEncryptedBackup(enc)).toBe(true);
    expect(enc.data).not.toContain('مرحبا');
    expect(await decryptBackup(enc, 'secret12')).toBe(json);
  });
  it('fails on wrong password and tampering', async () => {
    const enc = await encryptBackup('hello world', 'secret12');
    expect(await decryptBackup(enc, 'wrongpass')).toBeNull();
    const t = { ...enc, data: enc.data.slice(0, -4) + 'AAAA' };
    expect(await decryptBackup(t, 'secret12')).toBeNull();
  });
  it('rejects weak password; handles big payloads', async () => {
    await expect(encryptBackup('x', '123')).rejects.toThrow();
    const big = 'x'.repeat(300_000);
    expect(await decryptBackup(await encryptBackup(big, 'secret12'), 'secret12')).toBe(big);
  });
});

describe('storageHealth helpers', () => {
  it('quota detection, bytes, age', () => {
    expect(isQuotaError({ name: 'QuotaExceededError' })).toBe(true);
    expect(isQuotaError({ inner: { name: 'QuotaExceededError' } })).toBe(true);
    expect(isQuotaError(new Error('x'))).toBe(false);
    expect(formatBytes(2048)).toBe('2 KB');
    expect(backupAgeDays(undefined)).toBeNull();
    expect(backupAgeDays('2026-12-01T00:00:00Z', new Date('2026-12-11T00:00:00Z'))).toBe(10);
  });
});
