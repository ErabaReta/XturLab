import type { Result } from '@core';

/**
 * Raw JSON persistence. Callers MUST validate what `readJson` returns (valibot):
 * storage is external data that an old version or another tab may have written.
 */
export function readJson(key: string): Result<unknown> {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (raw === null || raw === undefined) return { ok: false, reason: 'missing' };
    return { ok: true, value: JSON.parse(raw) as unknown };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : 'unreadable' };
  }
}

export function writeJson(key: string, value: unknown): Result<void> {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
    return { ok: true, value: undefined };
  } catch (e) {
    // Quota exceeded or storage disabled (private mode): the app keeps working without it.
    return { ok: false, reason: e instanceof Error ? e.message : 'unwritable' };
  }
}
