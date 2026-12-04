import { err, ok, type CameraState, type Result, type SkyObject } from '@core';
import { Color, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import type { Renderer, RendererEvents } from '../renderer';
import { BodySprites, type BodyLabels } from './body-sprites';
import { SCENE_PALETTE } from './palette';
import { SkyDome, type CardinalLabels } from './sky-dome';
import { tanUnitsPerPixel } from './sky-geometry';

export interface ThreeRendererLabels {
  bodies: BodyLabels;
  cardinals: CardinalLabels;
}

/** Cap device pixel ratio: above 2 the cost grows faster than anyone can see (CLAUDE.md). */
const MAX_DPR = 2;
const RAD_TO_DEG = 180 / Math.PI;

/** Twilight band for the sky tint: Sun from −18° (astronomical night) to +6°. */
const SKY_TINT_START_RAD = (-18 * Math.PI) / 180;
const SKY_TINT_END_RAD = (6 * Math.PI) / 180;

export class ThreeRenderer implements Renderer {
  private renderer: WebGLRenderer | null = null;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(70, 1, 0.1, 1000);
  private readonly dome: SkyDome;
  private readonly bodies: BodySprites;
  private readonly skyNight = new Color(SCENE_PALETTE.skyNight);
  private readonly skyDay = new Color(SCENE_PALETTE.skyDay);
  private readonly skyColor = new Color(SCENE_PALETTE.skyNight);
  private viewportHeightPx = 1;
  private lastFovRad = Number.NaN;
  private canvas: HTMLCanvasElement | null = null;
  private events: RendererEvents | null = null;

  constructor(labels: ThreeRendererLabels) {
    this.dome = new SkyDome(labels.cardinals);
    this.bodies = new BodySprites(labels.bodies);
    this.scene.add(this.dome.group, this.bodies.group);
    this.scene.background = this.skyColor;
    // Yaw (azimuth) first, then pitch (altitude) in the rotated frame: no gimbal flip at the zenith.
    this.camera.rotation.order = 'YXZ';
  }

  mount(canvas: HTMLCanvasElement, events: RendererEvents): Result<void> {
    try {
      this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
    } catch (e) {
      return err(e instanceof Error ? e.message : 'WebGL unavailable');
    }
    this.canvas = canvas;
    this.events = events;
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
    return ok(undefined);
  }

  setObjects(objects: readonly SkyObject[]): void {
    this.bodies.setObjects(objects);
    const sun = objects.find((o) => o.kind === 'sun');
    const t = sun
      ? Math.min(
          1,
          Math.max(
            0,
            (sun.horizontal.altRad - SKY_TINT_START_RAD) / (SKY_TINT_END_RAD - SKY_TINT_START_RAD),
          ),
        )
      : 0;
    this.skyColor.copy(this.skyNight).lerp(this.skyDay, t);
  }

  render(camera: CameraState): void {
    if (!this.renderer) return;
    // Camera looks down −z (north) by default; +y rotation turns toward west, so negate azimuth.
    this.camera.rotation.set(camera.altRad, -camera.azRad, 0);
    if (camera.fovRad !== this.lastFovRad) {
      this.lastFovRad = camera.fovRad;
      this.camera.fov = camera.fovRad * RAD_TO_DEG;
      this.camera.updateProjectionMatrix();
      this.updatePixelScale();
    }
    this.renderer.render(this.scene, this.camera);
  }

  setAnimationLoop(callback: ((timeMs: number) => void) | null): void {
    this.renderer?.setAnimationLoop(callback);
  }

  resize(widthPx: number, heightPx: number, devicePixelRatio: number): void {
    if (!this.renderer) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, MAX_DPR));
    // false: CSS controls the canvas size; we only set the drawing buffer.
    this.renderer.setSize(widthPx, heightPx, false);
    this.camera.aspect = widthPx / Math.max(1, heightPx);
    this.camera.updateProjectionMatrix();
    this.viewportHeightPx = heightPx;
    this.updatePixelScale();
  }

  dispose(): void {
    this.canvas?.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas?.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.renderer?.setAnimationLoop(null);
    this.dome.dispose();
    this.bodies.dispose();
    this.renderer?.dispose();
    this.renderer = null;
  }

  private updatePixelScale(): void {
    const fovRad = Number.isNaN(this.lastFovRad) ? this.camera.fov / RAD_TO_DEG : this.lastFovRad;
    const unitsPerPx = tanUnitsPerPixel(fovRad, this.viewportHeightPx);
    this.dome.setPixelScale(unitsPerPx);
    this.bodies.setPixelScale(unitsPerPx);
  }

  private readonly handleContextLost = (event: Event): void => {
    // preventDefault tells the browser we want the context back.
    event.preventDefault();
    this.events?.onContextLost();
  };

  // Three.js re-creates its GL state on restore and re-uploads geometries and canvas
  // textures from their retained source data on the next draw.
  private readonly handleContextRestored = (): void => {
    this.events?.onContextRestored();
  };
}
