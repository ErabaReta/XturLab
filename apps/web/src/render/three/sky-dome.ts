import {
  BackSide,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineLoop,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { SCENE_PALETTE } from './palette';
import { SKY_RADIUS, horizontalToVector } from './sky-geometry';
import { createTextSprite, type TextSprite } from './text-sprite';

/** Render order: bodies (0) → ground (10) dims them → horizon (15) → labels (20). */
export const RENDER_ORDER = { bodies: 0, ground: 10, horizon: 15, labels: 20 } as const;

const GROUND_RADIUS = SKY_RADIUS * 0.9;
const HORIZON_SEGMENTS = 256;
/** Cardinal letters sit just above the horizon so they don't straddle the line. */
const CARDINAL_ALT_RAD = (2 * Math.PI) / 180;

export interface CardinalLabels {
  n: string;
  e: string;
  s: string;
  w: string;
}

/** Ground, horizon line and N/E/S/W markers. */
export class SkyDome {
  readonly group = new Group();
  private readonly groundGeometry: SphereGeometry;
  private readonly groundMaterial: MeshBasicMaterial;
  private readonly horizonGeometry: BufferGeometry;
  private readonly horizonMaterial: LineBasicMaterial;
  private readonly cardinals: TextSprite[] = [];

  constructor(labels: CardinalLabels) {
    // Lower hemisphere seen from inside. Semi-transparent so the Sun and Moon stay
    // visible (dimmed) below the horizon: the app shows the sky "through the ground".
    this.groundGeometry = new SphereGeometry(
      GROUND_RADIUS,
      48,
      12,
      0,
      Math.PI * 2,
      Math.PI / 2,
      Math.PI / 2,
    );
    this.groundMaterial = new MeshBasicMaterial({
      color: SCENE_PALETTE.ground,
      transparent: true,
      opacity: SCENE_PALETTE.groundOpacity,
      side: BackSide,
      depthWrite: false,
    });
    const ground = new Mesh(this.groundGeometry, this.groundMaterial);
    ground.renderOrder = RENDER_ORDER.ground;
    this.group.add(ground);

    const positions = new Float32Array(HORIZON_SEGMENTS * 3);
    for (let i = 0; i < HORIZON_SEGMENTS; i++) {
      const a = (i / HORIZON_SEGMENTS) * Math.PI * 2;
      positions[i * 3] = GROUND_RADIUS * Math.sin(a);
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = -GROUND_RADIUS * Math.cos(a);
    }
    this.horizonGeometry = new BufferGeometry();
    this.horizonGeometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    this.horizonMaterial = new LineBasicMaterial({
      color: SCENE_PALETTE.horizon,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    const horizon = new LineLoop(this.horizonGeometry, this.horizonMaterial);
    horizon.renderOrder = RENDER_ORDER.horizon;
    this.group.add(horizon);

    const entries: [string, number, string][] = [
      [labels.n, 0, SCENE_PALETTE.cardinalNorth],
      [labels.e, Math.PI / 2, SCENE_PALETTE.cardinal],
      [labels.s, Math.PI, SCENE_PALETTE.cardinal],
      [labels.w, (3 * Math.PI) / 2, SCENE_PALETTE.cardinal],
    ];
    const position = new Vector3();
    for (const [text, azRad, color] of entries) {
      const label = createTextSprite(text, { color, fontPx: 18, weight: 650 });
      horizontalToVector(CARDINAL_ALT_RAD, azRad, GROUND_RADIUS, position);
      label.sprite.position.copy(position);
      label.sprite.center.set(0.5, 0);
      label.sprite.renderOrder = RENDER_ORDER.labels;
      this.cardinals.push(label);
      this.group.add(label.sprite);
    }
  }

  /** Keeps labels at a constant pixel size. Call when FOV or viewport height changes. */
  setPixelScale(unitsPerPx: number): void {
    for (const label of this.cardinals) {
      label.sprite.scale.set(label.widthPx * unitsPerPx, label.heightPx * unitsPerPx, 1);
    }
  }

  dispose(): void {
    this.groundGeometry.dispose();
    this.groundMaterial.dispose();
    this.horizonGeometry.dispose();
    this.horizonMaterial.dispose();
    for (const label of this.cardinals) label.dispose();
  }
}
