import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { horizontalToVector, tanUnitsPerPixel } from './sky-geometry';

const DEG = Math.PI / 180;

/** Same camera setup as ThreeRenderer.render(). */
function cameraLookingAt(altRad: number, azRad: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(60, 1, 0.1, 1000);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(altRad, -azRad, 0);
  camera.updateMatrixWorld();
  return camera;
}

function project(camera: PerspectiveCamera, altRad: number, azRad: number): Vector3 {
  return horizontalToVector(altRad, azRad, 100, new Vector3()).project(camera);
}

describe('horizontal → scene orientation', () => {
  it('maps north, east, zenith to −z, +x, +y', () => {
    const v = new Vector3();
    expect(
      horizontalToVector(0, 0, 1, v)
        .toArray()
        .map((n) => Math.round(n)),
    ).toEqual([0, 0, -1]);
    expect(
      horizontalToVector(0, 90 * DEG, 1, v)
        .toArray()
        .map((n) => Math.round(n)),
    ).toEqual([1, 0, -0]);
    expect(horizontalToVector(90 * DEG, 0, 1, v).y).toBeCloseTo(1, 12);
  });

  it.each([0, 90, 180, 270, 333])('camera at az %i° centres that direction', (azDeg) => {
    const camera = cameraLookingAt(20 * DEG, azDeg * DEG);
    const p = project(camera, 20 * DEG, azDeg * DEG);
    expect(p.x).toBeCloseTo(0, 9);
    expect(p.y).toBeCloseTo(0, 9);
  });

  it('facing north, east is on the right and higher altitude is up (not mirrored)', () => {
    const camera = cameraLookingAt(0, 0);
    expect(project(camera, 0, 10 * DEG).x).toBeGreaterThan(0);
    expect(project(camera, 10 * DEG, 0).y).toBeGreaterThan(0);
  });

  it('facing south, west is on the right', () => {
    const camera = cameraLookingAt(0, 180 * DEG);
    expect(project(camera, 0, 190 * DEG).x).toBeGreaterThan(0);
  });

  it('looking straight up does not flip', () => {
    const camera = cameraLookingAt(90 * DEG, 0);
    // With the view tilted up from north, north is at the bottom of the screen.
    expect(project(camera, 80 * DEG, 0).y).toBeLessThan(0);
  });
});

describe('tanUnitsPerPixel', () => {
  it('spans the full vertical FOV across the viewport height', () => {
    expect(tanUnitsPerPixel(90 * DEG, 1000) * 1000).toBeCloseTo(2, 12);
  });
});
