import { clamp, wrapTwoPi, type CameraState } from '@core';
import type { CameraController, InputSurface } from './camera-controller';

const DEG = Math.PI / 180;
const MIN_FOV_RAD = 10 * DEG;
const MAX_FOV_RAD = 100 * DEG;
const MAX_ALT_RAD = Math.PI / 2;
/** Inertia half-life after the finger lifts. ~250 ms feels natural without drifting long. */
const INERTIA_HALF_LIFE_MS = 120;
const MIN_SPEED_RAD_PER_MS = 1e-6;
const WHEEL_ZOOM_PER_PIXEL = 0.0015;
const KEY_STEP_RAD = 5 * DEG;
const KEY_ZOOM_FACTOR = 1.15;

export interface DragControllerOptions {
  initial: CameraState;
  /** Continue turning briefly after release. Disable for prefers-reduced-motion. */
  inertia: boolean;
}

interface PointerPos {
  x: number;
  y: number;
}

/**
 * "Grab the sky": the point under the finger follows the finger.
 * One pointer rotates, two pointers pinch-zoom, wheel zooms, arrow keys and +/- for keyboards.
 */
export class DragController implements CameraController {
  private readonly state: CameraState;
  private readonly inertia: boolean;
  private surface: InputSurface | null = null;
  private readonly pointers = new Map<number, PointerPos>();
  private pinchStartDistPx = 0;
  private pinchStartFovRad = 0;
  private velAzRadPerMs = 0;
  private velAltRadPerMs = 0;
  private lastMoveTimeMs = 0;

  constructor(options: DragControllerOptions) {
    this.state = { ...options.initial };
    this.inertia = options.inertia;
  }

  attach(surface: InputSurface): void {
    this.detach();
    this.surface = surface;
    surface.addEventListener('pointerdown', this.onPointerDown);
    surface.addEventListener('pointermove', this.onPointerMove);
    surface.addEventListener('pointerup', this.onPointerUp);
    surface.addEventListener('pointercancel', this.onPointerUp);
    surface.addEventListener('wheel', this.onWheel, { passive: false });
    surface.addEventListener('keydown', this.onKeyDown);
  }

  detach(): void {
    const s = this.surface;
    if (!s) return;
    s.removeEventListener('pointerdown', this.onPointerDown);
    s.removeEventListener('pointermove', this.onPointerMove);
    s.removeEventListener('pointerup', this.onPointerUp);
    s.removeEventListener('pointercancel', this.onPointerUp);
    s.removeEventListener('wheel', this.onWheel);
    s.removeEventListener('keydown', this.onKeyDown);
    this.surface = null;
    this.pointers.clear();
  }

  update(dtMs: number): CameraState {
    if (this.pointers.size === 0 && (this.velAzRadPerMs !== 0 || this.velAltRadPerMs !== 0)) {
      this.rotate(this.velAzRadPerMs * dtMs, this.velAltRadPerMs * dtMs);
      const decay = Math.pow(0.5, dtMs / INERTIA_HALF_LIFE_MS);
      this.velAzRadPerMs *= decay;
      this.velAltRadPerMs *= decay;
      if (Math.hypot(this.velAzRadPerMs, this.velAltRadPerMs) < MIN_SPEED_RAD_PER_MS) {
        this.velAzRadPerMs = 0;
        this.velAltRadPerMs = 0;
      }
    }
    return this.state;
  }

  private rotate(dAzRad: number, dAltRad: number): void {
    this.state.azRad = wrapTwoPi(this.state.azRad + dAzRad);
    this.state.altRad = clamp(this.state.altRad + dAltRad, -MAX_ALT_RAD, MAX_ALT_RAD);
  }

  private zoomTo(fovRad: number): void {
    this.state.fovRad = clamp(fovRad, MIN_FOV_RAD, MAX_FOV_RAD);
  }

  /** Angle covered by one screen pixel, from the vertical field of view. */
  private radPerPx(): number {
    return this.state.fovRad / Math.max(1, this.surface?.clientHeight ?? 1);
  }

  private pinchDistance(): number {
    const [a, b] = [...this.pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  private readonly onPointerDown = (e: PointerEvent): void => {
    this.surface?.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.velAzRadPerMs = 0;
    this.velAltRadPerMs = 0;
    this.lastMoveTimeMs = e.timeStamp;
    if (this.pointers.size === 2) {
      this.pinchStartDistPx = this.pinchDistance();
      this.pinchStartFovRad = this.state.fovRad;
    }
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;
    const dxPx = e.clientX - prev.x;
    const dyPx = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    if (this.pointers.size === 1) {
      const k = this.radPerPx();
      // Finger right → sky moves right → we look further left (west of current azimuth).
      const dAz = -dxPx * k;
      // Finger down → sky moves down → we look higher.
      const dAlt = dyPx * k;
      this.rotate(dAz, dAlt);
      const dtMs = Math.max(1, e.timeStamp - this.lastMoveTimeMs);
      this.velAzRadPerMs = dAz / dtMs;
      this.velAltRadPerMs = dAlt / dtMs;
      this.lastMoveTimeMs = e.timeStamp;
    } else if (this.pointers.size === 2 && this.pinchStartDistPx > 0) {
      const dist = this.pinchDistance();
      if (dist > 0) this.zoomTo((this.pinchStartFovRad * this.pinchStartDistPx) / dist);
    }
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    this.pointers.delete(e.pointerId);
    this.surface?.releasePointerCapture(e.pointerId);
    // A finger held still before lifting should not fling the sky.
    const idleMs = e.timeStamp - this.lastMoveTimeMs;
    if (!this.inertia || this.pointers.size > 0 || idleMs > 80) {
      this.velAzRadPerMs = 0;
      this.velAltRadPerMs = 0;
    }
    if (this.pointers.size < 2) this.pinchStartDistPx = 0;
  };

  private readonly onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.zoomTo(this.state.fovRad * Math.exp(e.deltaY * WHEEL_ZOOM_PER_PIXEL));
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const step = KEY_STEP_RAD * (this.state.fovRad / (60 * DEG));
    switch (e.key) {
      case 'ArrowLeft':
        this.rotate(-step, 0);
        break;
      case 'ArrowRight':
        this.rotate(step, 0);
        break;
      case 'ArrowUp':
        this.rotate(0, step);
        break;
      case 'ArrowDown':
        this.rotate(0, -step);
        break;
      case '+':
      case '=':
        this.zoomTo(this.state.fovRad / KEY_ZOOM_FACTOR);
        break;
      case '-':
        this.zoomTo(this.state.fovRad * KEY_ZOOM_FACTOR);
        break;
      default:
        return;
    }
    e.preventDefault();
  };
}
