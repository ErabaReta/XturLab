import { afterEach, describe, expect, it, vi } from 'vitest';
import { readJson, writeJson } from './storage';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('storage', () => {
  it('round-trips JSON', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    expect(writeJson('k', { a: 1 })).toEqual({ ok: true, value: undefined });
    expect(readJson('k')).toEqual({ ok: true, value: { a: 1 } });
  });

  it('reports missing keys and corrupt JSON without throwing', () => {
    vi.stubGlobal('localStorage', memoryStorage({ bad: '{not json' }));
    expect(readJson('nope')).toEqual({ ok: false, reason: 'missing' });
    expect(readJson('bad').ok).toBe(false);
  });

  it('survives storage that throws (private mode, quota)', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    });
    expect(readJson('k')).toEqual({ ok: false, reason: 'SecurityError' });
    expect(writeJson('k', 1)).toEqual({ ok: false, reason: 'QuotaExceededError' });
  });
});
