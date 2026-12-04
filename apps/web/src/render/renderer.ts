import type { CameraState, Result, SkyObject } from '@core';

export interface RendererEvents {
  /** The GPU context was lost (driver reset, too many tabs...). Drawing is paused. */
  onContextLost(): void;
  /** The GPU context is back and GPU resources were rebuilt. */
  onContextRestored(): void;
}

/**
 * Draws the sky. Receives objects and a camera; knows nothing about UI or input.
 */
export interface Renderer {
  /** Fails (without throwing) when WebGL is unavailable. */
  mount(canvas: HTMLCanvasElement, events: RendererEvents): Result<void>;
  /** Slow path (~1 Hz): replace what is on the sky. */
  setObjects(objects: readonly SkyObject[]): void;
  /** Every frame. Must not allocate. */
  render(camera: CameraState): void;
  /** Runs `callback` once per display frame (or per XR frame later); null stops it. */
  setAnimationLoop(callback: ((timeMs: number) => void) | null): void;
  resize(widthPx: number, heightPx: number, devicePixelRatio: number): void;
  dispose(): void;
}
