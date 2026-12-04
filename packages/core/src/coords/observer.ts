import { DEG_TO_RAD } from './angles';

export type ObserverSource = 'gps' | 'manual' | 'session';

/** Where the sky is seen from. Geodetic (WGS 84) latitude, east-positive longitude. */
export interface Observer {
  readonly latRad: number;
  readonly lonRad: number;
  /** Height above the WGS 84 ellipsoid (≈ sea level), km. */
  readonly altKm: number;
  readonly source: ObserverSource;
}

export function isValidLatLonDeg(latDeg: number, lonDeg: number): boolean {
  return (
    Number.isFinite(latDeg) &&
    Number.isFinite(lonDeg) &&
    latDeg >= -90 &&
    latDeg <= 90 &&
    lonDeg >= -180 &&
    lonDeg <= 180
  );
}

export function observerFromDegrees(
  latDeg: number,
  lonDeg: number,
  altKm: number,
  source: ObserverSource,
): Observer {
  return { latRad: latDeg * DEG_TO_RAD, lonRad: lonDeg * DEG_TO_RAD, altKm, source };
}
