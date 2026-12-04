import { refractAltitudeRad } from '../coords/refraction';
import type { Observer } from '../coords/observer';
import type { Ephemeris, EphemerisBody } from '../ephemeris/ephemeris';
import type { SkyObject } from './sky-object';

const BODIES: readonly EphemerisBody[] = ['sun', 'moon'];

export type SceneErrorHandler = (objectId: string, reason: string) => void;

/**
 * Computes what to draw. A body whose computation fails is skipped and reported,
 * never thrown, so one bad object cannot stop the sky from rendering.
 */
export function buildScene(
  ephemeris: Ephemeris,
  timeUtcMs: number,
  observer: Observer,
  onError?: SceneErrorHandler,
): SkyObject[] {
  const objects: SkyObject[] = [];
  for (const body of BODIES) {
    try {
      const airless = ephemeris.horizontal(body, timeUtcMs, observer);
      objects.push({
        id: body,
        kind: body,
        horizontal: { altRad: refractAltitudeRad(airless.altRad), azRad: airless.azRad },
      });
    } catch (e) {
      onError?.(body, e instanceof Error ? e.message : String(e));
    }
  }
  return objects;
}
