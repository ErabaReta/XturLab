/** Milliseconds in one day of 86 400 SI seconds. */
export const MS_PER_DAY = 86_400_000;

/**
 * J2000.0 epoch = JD 2451545.0 = 2000-01-01 12:00:00 (IAU 1976 / Meeus, Astronomical
 * Algorithms 2nd ed., ch. 7), expressed here as Unix milliseconds in UTC.
 * Unix epoch 1970-01-01 00:00 = JD 2440587.5 (USNO), so
 * (2451545.0 - 2440587.5) * 86 400 000 = 946 728 000 000.
 */
export const J2000_UTC_MS = 946_728_000_000;

/** Unix epoch as a Julian Date (USNO). */
export const UNIX_EPOCH_JD = 2_440_587.5;

/** Days since J2000.0 on the UT scale, the time argument astronomy-engine expects. */
export function utcMsToJ2000Days(timeUtcMs: number): number {
  return (timeUtcMs - J2000_UTC_MS) / MS_PER_DAY;
}

/** Julian Date (UT) of a Unix-millisecond UTC instant. */
export function utcMsToJulianDate(timeUtcMs: number): number {
  return UNIX_EPOCH_JD + timeUtcMs / MS_PER_DAY;
}
