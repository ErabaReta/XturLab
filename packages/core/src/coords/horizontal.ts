/**
 * Horizontal (alt-az) coordinates for a topocentric observer.
 * altRad: angle above the horizon, [-π/2, π/2].
 * azRad:  from true north, eastward, [0, 2π).
 */
export interface Horizontal {
  altRad: number;
  azRad: number;
}
