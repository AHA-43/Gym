import { describe, expect, it } from 'vitest';
import { cloudDue, cloudId, generateRecoveryCode, normalizeCode } from './cloudBackup';
import { decryptBackup, encryptBackup } from '../db/backupCrypto';

describe('cloud backup helpers', () => {
  it('recovery codes are 16 unambiguous chars in 4 groups and differ each time', () => {
    const a = generateRecoveryCode();
    expect(a).toMatch(/^([A-HJ-NP-Z2-9]{4}-){3}[A-HJ-NP-Z2-9]{4}$/);
    expect(generateRecoveryCode()).not.toBe(a);
  });
  it('the id is a stable sha256 of the normalized code and does not contain the code', async () => {
    const id = await cloudId('abcd-efgh-jklm-npqr');
    expect(id).toMatch(/^[a-f0-9]{64}$/);
    expect(await cloudId('ABCDEFGHJKLMNPQR')).toBe(id);
    expect(id.toUpperCase()).not.toContain('ABCDEFGH');
    expect(normalizeCode('ab-cd ef')).toBe('ABCDEF');
  });
  it('the payload only opens with the right code', async () => {
    const enc = await encryptBackup('{"x":1}', normalizeCode('ABCD-EFGH-JKLM-NPQR'));
    expect(await decryptBackup(enc, normalizeCode('abcd efgh jklm npqr'))).toBe('{"x":1}');
    expect(await decryptBackup(enc, 'WRONGCODE123456')).toBeNull();
    expect(JSON.stringify(enc)).not.toContain('"x"');
  });
  it('is due after a day or when never uploaded', () => {
    const now = Date.parse('2026-12-12T12:00:00Z');
    expect(cloudDue(undefined, now)).toBe(true);
    expect(cloudDue('2026-12-12T01:00:00Z', now)).toBe(false);
    expect(cloudDue('2026-12-10T01:00:00Z', now)).toBe(true);
  });
});
