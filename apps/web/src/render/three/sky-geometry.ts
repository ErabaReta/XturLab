import type { Vector3 } from 'three';

/** Radius of the celestial sphere in scene units. Only directions matter. */
export const SKY_RADIUS = 100;

/**
 * Horizontal (alt, az from north eastward) → Three.js world direction.
 * World axes: +x = east, +y = up (zenith), −z = north. Writes into `out`, no allocation.
 */
export function horizontalToVector(
  altRad: number,
  azRad: number,
  radius: number,
  out: Vector3,
): Vector3 {
  const cosAlt = Math.cos(altRad);
  return out.set(
    radius * cosAlt * Math.sin(azRad),
    radius * Math.sin(altRad),
    -radius * cosAlt * Math.cos(azRad),
  );
}

/**
 * World-units-per-pixel factor for sprites with sizeAttenuation=false: their scale is an
 * angular size (tangent units), so 1 px = 2·tan(fov/2) / viewport height.
 */
export function tanUnitsPerPixel(fovRad: number, viewportHeightPx: number): number {
  return (2 * Math.tan(fovRad / 2)) / Math.max(1, viewportHeightPx);
}
