import { describe, expect, it } from 'vitest';
import { DragController } from './drag-controller';
import type { InputSurface } from './camera-controller';

const DEG = Math.PI / 180;

/** A minimal stand-in for the canvas: EventTarget exists in Node, PointerEvent does not. */
class FakeSurface extends EventTarget {
  clientHeight = 600;
  setPointerCapture(): void {}
  releasePointerCapture(): void {}
}

function pointer(type: string, id: number, x: number, y: number, timeMs: number): Event {
  const e = new Event(type);
  Object.defineProperties(e, {
    pointerId: { value: id },
    clientX: { value: x },
    clientY: { value: y },
    timeStamp: { value: timeMs },
  });
  return e;
}

function setup(inertia = false) {
  const surface = new FakeSurface();
  const controller = new DragController({
    initial: { azRad: Math.PI, altRad: 0, fovRad: 60 * DEG },
    inertia,
  });
  // FakeSurface implements every member InputSurface uses; the DOM-typed listener
  // signatures differ only in event subtype.
  controller.attach(surface as unknown as InputSurface);
  return { surface, controller };
}

describe('DragController', () => {
  it('dragging right turns the view west (azimuth decreases), sky follows the finger', () => {
    const { surface, controller } = setup();
    surface.dispatchEvent(pointer('pointerdown', 1, 100, 300, 0));
    surface.dispatchEvent(pointer('pointermove', 1, 200, 300, 16));
    // 100 px at 60° per 600 px = 10°.
    expect(controller.update(16).azRad).toBeCloseTo(Math.PI - 10 * DEG, 9);
  });

  it('dragging down looks up, and altitude is clamped at the zenith', () => {
    const { surface, controller } = setup();
    surface.dispatchEvent(pointer('pointerdown', 1, 0, 0, 0));
    surface.dispatchEvent(pointer('pointermove', 1, 0, 60, 16));
    expect(controller.update(16).altRad).toBeCloseTo(6 * DEG, 9);
    surface.dispatchEvent(pointer('pointermove', 1, 0, 100_000, 32));
    expect(controller.update(16).altRad).toBe(Math.PI / 2);
  });

  it('pinching apart zooms in', () => {
    const { surface, controller } = setup();
    surface.dispatchEvent(pointer('pointerdown', 1, 100, 300, 0));
    surface.dispatchEvent(pointer('pointerdown', 2, 200, 300, 0));
    surface.dispatchEvent(pointer('pointermove', 2, 300, 300, 16));
    expect(controller.update(16).fovRad).toBeCloseTo(30 * DEG, 9);
  });

  it('keeps turning after a fling only when inertia is enabled', () => {
    for (const inertia of [false, true]) {
      const { surface, controller } = setup(inertia);
      surface.dispatchEvent(pointer('pointerdown', 1, 100, 300, 0));
      surface.dispatchEvent(pointer('pointermove', 1, 130, 300, 16));
      surface.dispatchEvent(pointer('pointerup', 1, 130, 300, 20));
      const before = controller.update(0).azRad;
      const after = controller.update(16).azRad;
      expect(after !== before).toBe(inertia);
    }
  });

  it('stops listening after detach', () => {
    const { surface, controller } = setup();
    controller.detach();
    surface.dispatchEvent(pointer('pointerdown', 1, 0, 0, 0));
    surface.dispatchEvent(pointer('pointermove', 1, 300, 0, 16));
    expect(controller.update(16).azRad).toBe(Math.PI);
  });
});
