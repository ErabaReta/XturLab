import type { Result } from '@core';

export interface GeoFix {
  latDeg: number;
  lonDeg: number;
  /** Height above the WGS 84 ellipsoid, km. 0 when the device does not report it. */
  altKm: number;
}

/** Machine-readable failure reasons; the UI maps them to messages. */
export type GeoFailure = 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'insecure';
export type GeoPermission = 'granted' | 'prompt' | 'denied' | 'unknown';

/** IUGG mean Earth radius R1 = 6371.0088 km (Moritz, Geodetic Reference System 1980). */
const EARTH_MEAN_RADIUS_KM = 6371.0088;
/** Below about 1 km, a new position makes no visible difference to the sky (CLAUDE.md). */
export const MIN_MOVE_KM = 1;
const FIX_TIMEOUT_MS = 15_000;
const FIX_MAX_AGE_MS = 5 * 60_000;

function geolocationApi(): Geolocation | undefined {
  return globalThis.navigator?.geolocation;
}

function failureFrom(error: GeolocationPositionError): GeoFailure {
  // Numeric codes from the W3C Geolocation API spec: 1 denied, 2 unavailable, 3 timeout.
  if (error.code === 1) return 'denied';
  if (error.code === 3) return 'timeout';
  return 'unavailable';
}

function fixFrom(position: GeolocationPosition): GeoFix {
  const { latitude, longitude, altitude } = position.coords;
  return { latDeg: latitude, lonDeg: longitude, altKm: (altitude ?? 0) / 1000 };
}

function precheck(): GeoFailure | null {
  if (globalThis.isSecureContext === false) return 'insecure';
  if (!geolocationApi()) return 'unsupported';
  return null;
}

/** Asks for one position. Shows the browser prompt if needed: call from a user gesture. */
export function getCurrentPosition(): Promise<Result<GeoFix>> {
  const blocked = precheck();
  if (blocked) return Promise.resolve({ ok: false, reason: blocked });
  return new Promise((resolve) => {
    try {
      geolocationApi()?.getCurrentPosition(
        (position) => resolve({ ok: true, value: fixFrom(position) }),
        (error) => resolve({ ok: false, reason: failureFrom(error) }),
        { enableHighAccuracy: false, timeout: FIX_TIMEOUT_MS, maximumAge: FIX_MAX_AGE_MS },
      );
    } catch {
      resolve({ ok: false, reason: 'unavailable' });
    }
  });
}

/** Current permission state without prompting. 'unknown' where the Permissions API is missing (older Safari). */
export async function queryGeolocationPermission(): Promise<GeoPermission> {
  try {
    const status = await globalThis.navigator?.permissions?.query({ name: 'geolocation' });
    return status?.state ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

/** Great-circle distance (haversine), km. */
export function distanceKm(a: GeoFix, b: GeoFix): number {
  const toRad = Math.PI / 180;
  const dLat = (b.latDeg - a.latDeg) * toRad;
  const dLon = (b.lonDeg - a.lonDeg) * toRad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latDeg * toRad) * Math.cos(b.latDeg * toRad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_MEAN_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Follows the device position, calling `onMove` only when it moved ≥ MIN_MOVE_KM from the
 * last reported fix (GPS jitter filter). Returns a stop function.
 */
export function watchPosition(from: GeoFix, onMove: (fix: GeoFix) => void): () => void {
  const api = geolocationApi();
  if (precheck() || !api) return () => {};
  let last = from;
  let id: number;
  try {
    id = api.watchPosition(
      (position) => {
        const fix = fixFrom(position);
        if (distanceKm(last, fix) >= MIN_MOVE_KM) {
          last = fix;
          onMove(fix);
        }
      },
      () => {
        // Losing the signal while moving is normal; keep the last good position.
      },
      { enableHighAccuracy: false, maximumAge: FIX_MAX_AGE_MS },
    );
  } catch {
    return () => {};
  }
  return () => api.clearWatch(id);
}
