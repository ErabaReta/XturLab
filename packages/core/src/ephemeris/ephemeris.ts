import type { Horizontal } from '../coords/horizontal';
import type { Observer } from '../coords/observer';

export type EphemerisBody = 'sun' | 'moon';

/**
 * Positions of solar-system bodies. Kept small on purpose; add methods only when
 * a feature needs them (rise/set, distance, phase...).
 */
export interface Ephemeris {
  /**
   * Airless apparent topocentric position of the body's centre: corrected for
   * light-time, aberration, precession, nutation and parallax, NOT for
   * atmospheric refraction (see coords/refraction).
   * May throw on invalid input; callers in the frame loop must guard it.
   */
  horizontal(body: EphemerisBody, timeUtcMs: number, observer: Observer): Horizontal;
}
