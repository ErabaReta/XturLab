import { DEG_TO_RAD, RAD_TO_DEG } from './angles';

/**
 * Atmospheric refraction: how much higher an object appears than its airless altitude.
 *
 * Formula: Sæmundsson (1986), as given in Meeus, Astronomical Algorithms 2nd ed.,
 * eq. 16.4: R [arcmin] = 1.02 / tan(h + 10.3 / (h + 5.11)), h = true altitude in degrees.
 * Assumes 1010 hPa and 10 °C at the observer (Meeus ch. 16).
 *
 * Below −1° the formula is meaningless (the object is not visible through the air
 * anyway), so the lift tapers linearly to 0 at the nadir. This matches
 * astronomy-engine's "normal" refraction option, so the sky stays continuous when
 * drawn below the horizon.
 */
export function refractionLiftRad(airlessAltRad: number): number {
  const altDeg = airlessAltRad * RAD_TO_DEG;
  if (altDeg < -90 || altDeg > 90) return 0;
  const hDeg = Math.max(altDeg, -1);
  let liftDeg = 1.02 / Math.tan((hDeg + 10.3 / (hDeg + 5.11)) * DEG_TO_RAD) / 60;
  if (altDeg < -1) {
    liftDeg *= (altDeg + 90) / (hDeg + 90);
  }
  return liftDeg * DEG_TO_RAD;
}

/** Apparent (refracted) altitude from an airless altitude. */
export function refractAltitudeRad(airlessAltRad: number): number {
  return airlessAltRad + refractionLiftRad(airlessAltRad);
}
