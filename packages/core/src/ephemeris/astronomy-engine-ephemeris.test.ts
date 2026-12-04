import { describe, expect, it } from 'vitest';
import { DEG_TO_RAD, RAD_TO_DEG } from '../coords/angles';
import { observerFromDegrees } from '../coords/observer';
import type { Horizontal } from '../coords/horizontal';
import { AstronomyEngineEphemeris } from './astronomy-engine-ephemeris';
import type { EphemerisBody } from './ephemeris';

/*
 * Reference: JPL Horizons API (https://ssd.jpl.nasa.gov/api/horizons.api), queried 2026-12-04.
 *   EPHEM_TYPE=OBSERVER, CENTER='coord@399', COORD_TYPE=GEODETIC, TIME_TYPE=UT,
 *   QUANTITIES='4' (apparent azimuth & elevation), APPARENT=AIRLESS, ANG_FORMAT=DEG,
 *   EXTRA_PREC=YES. Ephemeris source reported by Horizons: DE441.
 *   COMMAND '10' = Sun, '301' = Moon. Values are for the body's centre.
 *
 * Sites (public observatories, fixed for reproducibility):
 *   Greenwich: Royal Observatory, SITE_COORD='-0.0015,51.4778,0.046' (E-lon°, lat°, alt km)
 *   Paranal:   ESO Cerro Paranal, SITE_COORD='-70.4042,-24.6272,2.635'
 *
 * Tolerance, measured as the angle on the sky between our position and Horizons':
 *   Sun 0.003° (≈11″), Moon 0.005° (18″). Observed errors on 2026-12-04 were ≤ 2.3″ (Sun)
 *   and ≤ 4.2″ (Moon); the margin absorbs UT1−UTC and ΔT model differences. The Sun's
 *   disc is ~0.53° wide, so both are far below anything the eye can notice.
 */
const SITES = {
  greenwich: observerFromDegrees(51.4778, -0.0015, 0.046, 'manual'),
  paranal: observerFromDegrees(-24.6272, -70.4042, 2.635, 'manual'),
} as const;

interface Case {
  site: keyof typeof SITES;
  utc: string;
  body: EphemerisBody;
  azDeg: number;
  altDeg: number;
}

const CASES: readonly Case[] = [
  {
    site: 'greenwich',
    utc: '2026-03-20T22:00:00Z',
    body: 'sun',
    azDeg: 321.625460519,
    altDeg: -31.840784397,
  },
  {
    site: 'greenwich',
    utc: '2026-06-21T12:00:00Z',
    body: 'sun',
    azDeg: 179.110638489,
    altDeg: 61.956727502,
  },
  {
    site: 'greenwich',
    utc: '2026-12-21T08:00:00Z',
    body: 'sun',
    azDeg: 127.74878118,
    altDeg: -1.212729781,
  },
  {
    site: 'greenwich',
    utc: '2026-03-20T22:00:00Z',
    body: 'moon',
    azDeg: 307.516084751,
    altDeg: -11.692871999,
  },
  {
    site: 'greenwich',
    utc: '2026-06-21T12:00:00Z',
    body: 'moon',
    azDeg: 93.795461059,
    altDeg: 2.137571481,
  },
  {
    site: 'greenwich',
    utc: '2026-12-21T08:00:00Z',
    body: 'moon',
    azDeg: 343.587250455,
    altDeg: -14.985193763,
  },
  {
    site: 'paranal',
    utc: '2026-01-15T03:00:00Z',
    body: 'sun',
    azDeg: 212.850617264,
    altDeg: -36.893508004,
  },
  {
    site: 'paranal',
    utc: '2026-07-10T16:00:00Z',
    body: 'sun',
    azDeg: 14.673728426,
    altDeg: 41.825700431,
  },
  {
    site: 'paranal',
    utc: '2026-12-04T00:00:00Z',
    body: 'sun',
    azDeg: 240.329038822,
    altDeg: -9.16098116,
  },
  {
    site: 'paranal',
    utc: '2026-01-15T03:00:00Z',
    body: 'moon',
    azDeg: 160.766418344,
    altDeg: -35.88295133,
  },
  {
    site: 'paranal',
    utc: '2026-07-10T16:00:00Z',
    body: 'moon',
    azDeg: 314.19270298,
    altDeg: 23.007121878,
  },
  {
    site: 'paranal',
    utc: '2026-12-04T00:00:00Z',
    body: 'moon',
    azDeg: 196.869705084,
    altDeg: -55.056769623,
  },
];

const TOLERANCE_DEG: Record<EphemerisBody, number> = { sun: 0.003, moon: 0.005 };

/** Great-circle angle between two alt-az directions (haversine form, stable for small angles). */
export function separationDeg(a: Horizontal, bAltDeg: number, bAzDeg: number): number {
  const altB = bAltDeg * DEG_TO_RAD;
  const azB = bAzDeg * DEG_TO_RAD;
  const sinDAlt = Math.sin((altB - a.altRad) / 2);
  const sinDAz = Math.sin((azB - a.azRad) / 2);
  const h = sinDAlt * sinDAlt + Math.cos(a.altRad) * Math.cos(altB) * sinDAz * sinDAz;
  return 2 * Math.asin(Math.min(1, Math.sqrt(h))) * RAD_TO_DEG;
}

describe('AstronomyEngineEphemeris vs JPL Horizons (airless apparent alt/az)', () => {
  const ephemeris = new AstronomyEngineEphemeris();

  it.each(CASES)('$body at $site $utc', ({ site, utc, body, azDeg, altDeg }) => {
    const result = ephemeris.horizontal(body, Date.parse(utc), SITES[site]);
    const errorDeg = separationDeg(result, altDeg, azDeg);
    expect(errorDeg).toBeLessThan(TOLERANCE_DEG[body]);
    // Sign of altitude decides "above / below horizon" in the UI; it must agree.
    expect(Math.sign(result.altRad)).toBe(Math.sign(altDeg));
  });
});
