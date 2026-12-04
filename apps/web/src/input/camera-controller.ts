import type { CameraState } from '@core';

/** The subset of an element a controller listens to. HTMLElement satisfies it. */
export type InputSurface = Pick<
  HTMLElement,
  | 'addEventListener'
  | 'removeEventListener'
  | 'clientHeight'
  | 'setPointerCapture'
  | 'releasePointerCapture'
>;

/** Turns user input into where the camera looks. Never touches the renderer. */
export interface CameraController {
  attach(surface: InputSurface): void;
  /** Advances smoothing/inertia and returns the current state (the same object every call). */
  update(dtMs: number): CameraState;
  detach(): void;
}
