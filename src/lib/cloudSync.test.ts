import { describe, expect, it } from 'vitest';
import { decideSync } from './cloudSync';

describe('decideSync: an empty phone can never overwrite the cloud', () => {
  const base = { localEmpty: false, cloudAt: 'T1', lastCloudAt: 'T1', localChanged: false };
  it('new account, nothing anywhere → nothing to do', () => {
    expect(decideSync({ ...base, localEmpty: true, cloudAt: null })).toBe('noop');
  });
  it('first sync with local data and no cloud copy → push', () => {
    expect(decideSync({ ...base, cloudAt: null, lastCloudAt: undefined, localChanged: true })).toBe('push');
  });
  it('reinstalled app (empty) + cloud has data → pull, never push', () => {
    expect(decideSync({ ...base, localEmpty: true, lastCloudAt: undefined, localChanged: true })).toBe('pull');
  });
  it('local changes on top of the known cloud version → push', () => {
    expect(decideSync({ ...base, localChanged: true })).toBe('push');
  });
  it('nothing changed anywhere → noop', () => {
    expect(decideSync(base)).toBe('noop');
  });
  it('cloud changed elsewhere, local untouched → pull', () => {
    expect(decideSync({ ...base, cloudAt: 'T2' })).toBe('pull');
  });
  it('both changed (or never synced on a used phone) → ask her, never merge silently', () => {
    expect(decideSync({ ...base, cloudAt: 'T2', localChanged: true })).toBe('conflict');
    expect(decideSync({ ...base, lastCloudAt: undefined, localChanged: true })).toBe('conflict');
  });
});
