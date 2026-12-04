import type { Observer } from '@core';
import * as v from 'valibot';
import { logWarn, readJson, writeJson } from '../platform';

const KEY = 'astrolabe.settings';
const VERSION = 1;

const ObserverSchema = v.object({
  latRad: v.pipe(v.number(), v.minValue(-Math.PI / 2), v.maxValue(Math.PI / 2)),
  lonRad: v.pipe(v.number(), v.minValue(-Math.PI), v.maxValue(Math.PI)),
  altKm: v.pipe(v.number(), v.finite(), v.minValue(-1), v.maxValue(100)),
  source: v.picklist(['gps', 'manual']),
});

const SettingsSchema = v.object({
  version: v.literal(VERSION),
  observer: v.nullable(ObserverSchema),
});

export type PersistedSettings = v.InferOutput<typeof SettingsSchema>;

const DEFAULTS: PersistedSettings = { version: VERSION, observer: null };

/** Loads settings; anything missing, old or malformed resets to defaults instead of crashing. */
export function loadSettings(): PersistedSettings {
  const raw = readJson(KEY);
  if (!raw.ok) return DEFAULTS;
  const parsed = v.safeParse(SettingsSchema, raw.value);
  if (!parsed.success) {
    logWarn('stored settings invalid or from another version; using defaults');
    return DEFAULTS;
  }
  return parsed.output;
}

export function saveObserver(observer: Observer): void {
  // 'session' observers (set by someone else, later) are temporary and never saved.
  if (observer.source === 'session') return;
  const settings: PersistedSettings = {
    version: VERSION,
    observer: {
      latRad: observer.latRad,
      lonRad: observer.lonRad,
      altKm: observer.altKm,
      source: observer.source,
    },
  };
  const result = writeJson(KEY, settings);
  if (!result.ok) logWarn('could not save settings', result.reason);
}
