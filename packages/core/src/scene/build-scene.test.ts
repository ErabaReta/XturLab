import { describe, expect, it, vi } from 'vitest';
import { observerFromDegrees } from '../coords/observer';
import { refractAltitudeRad } from '../coords/refraction';
import type { Ephemeris } from '../ephemeris/ephemeris';
import { buildScene } from './build-scene';

const observer = observerFromDegrees(0, 0, 0, 'manual');

describe('buildScene', () => {
  it('returns Sun and Moon with refracted altitude and unchanged azimuth', () => {
    const ephemeris: Ephemeris = {
      horizontal: (body) =>
        body === 'sun' ? { altRad: 0.5, azRad: 1 } : { altRad: -0.2, azRad: 4 },
    };
    const objects = buildScene(ephemeris, 0, observer);
    expect(objects.map((o) => o.id)).toEqual(['sun', 'moon']);
    expect(objects[0]?.horizontal).toEqual({ altRad: refractAltitudeRad(0.5), azRad: 1 });
    expect(objects[1]?.horizontal.azRad).toBe(4);
  });

  it('skips and reports a body whose computation throws', () => {
    const ephemeris: Ephemeris = {
      horizontal: (body) => {
        if (body === 'moon') throw new Error('boom');
        return { altRad: 0, azRad: 0 };
      },
    };
    const onError = vi.fn();
    const objects = buildScene(ephemeris, 0, observer, onError);
    expect(objects.map((o) => o.id)).toEqual(['sun']);
    expect(onError).toHaveBeenCalledWith('moon', 'boom');
  });
});
