import type { SkyObject, SkyObjectKind } from '@core';
import {
  AdditiveBlending,
  CanvasTexture,
  Group,
  Sprite,
  SpriteMaterial,
  type Texture,
} from 'three';
import { SCENE_PALETTE } from './palette';
import { RENDER_ORDER } from './sky-dome';
import { SKY_RADIUS, horizontalToVector } from './sky-geometry';
import { createTextSprite, type TextSprite } from './text-sprite';

export interface BodyLabels {
  name(kind: SkyObjectKind): string;
  belowHorizon: string;
}

const GLOW_PX: Record<SkyObjectKind, number> = { sun: 46, moon: 36 };
/** Opacity of a body's glow when it is below the horizon (the ground also dims it). */
const BELOW_HORIZON_OPACITY = 0.85;

interface BodyView {
  glow: Sprite;
  glowMaterial: SpriteMaterial;
  labelAbove: TextSprite;
  labelBelow: TextSprite;
}

function createGlowTexture(kind: SkyObjectKind): Texture {
  const sizePx = 128;
  const canvas = document.createElement('canvas');
  canvas.width = sizePx;
  canvas.height = sizePx;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const r = sizePx / 2;
    const core = kind === 'sun' ? SCENE_PALETTE.sunCore : SCENE_PALETTE.moonCore;
    const glow = kind === 'sun' ? SCENE_PALETTE.sunGlow : SCENE_PALETTE.moonGlow;
    const gradient = ctx.createRadialGradient(r, r, 0, r, r, r);
    gradient.addColorStop(0, core);
    gradient.addColorStop(0.18, core);
    gradient.addColorStop(0.3, `${glow}0.75)`);
    gradient.addColorStop(0.6, `${glow}0.18)`);
    gradient.addColorStop(1, `${glow}0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, sizePx, sizePx);
  }
  return new CanvasTexture(canvas);
}

/** The Sun and Moon as glowing points with labels. One sprite each; there are only two. */
export class BodySprites {
  readonly group = new Group();
  private readonly views = new Map<SkyObjectKind, BodyView>();
  private readonly textures: Texture[] = [];

  constructor(labels: BodyLabels) {
    for (const kind of ['sun', 'moon'] as const) {
      const texture = createGlowTexture(kind);
      this.textures.push(texture);
      const glowMaterial = new SpriteMaterial({
        map: texture,
        transparent: true,
        blending: AdditiveBlending,
        depthTest: false,
        depthWrite: false,
        sizeAttenuation: false,
      });
      const glow = new Sprite(glowMaterial);
      glow.renderOrder = RENDER_ORDER.bodies;
      glow.visible = false;

      const name = labels.name(kind);
      const labelAbove = createTextSprite(name, { color: SCENE_PALETTE.label, fontPx: 15 });
      const labelBelow = createTextSprite(`${name} · ${labels.belowHorizon}`, {
        color: SCENE_PALETTE.labelMuted,
        fontPx: 14,
      });
      for (const label of [labelAbove, labelBelow]) {
        // Anchor at the label's top edge, with a gap, so the text sits under the glow.
        label.sprite.center.set(0.5, 1.9);
        label.sprite.renderOrder = RENDER_ORDER.labels;
        label.sprite.visible = false;
        this.group.add(label.sprite);
      }
      this.group.add(glow);
      this.views.set(kind, { glow, glowMaterial, labelAbove, labelBelow });
    }
  }

  setObjects(objects: readonly SkyObject[]): void {
    for (const view of this.views.values()) {
      view.glow.visible = false;
      view.labelAbove.sprite.visible = false;
      view.labelBelow.sprite.visible = false;
    }
    for (const object of objects) {
      const view = this.views.get(object.kind);
      if (!view) continue;
      const { altRad, azRad } = object.horizontal;
      const below = altRad < 0;
      horizontalToVector(altRad, azRad, SKY_RADIUS, view.glow.position);
      view.glowMaterial.opacity = below ? BELOW_HORIZON_OPACITY : 1;
      view.glow.visible = true;
      const label = below ? view.labelBelow : view.labelAbove;
      label.sprite.position.copy(view.glow.position);
      label.sprite.visible = true;
    }
  }

  setPixelScale(unitsPerPx: number): void {
    for (const [kind, view] of this.views) {
      const glowPx = GLOW_PX[kind] * unitsPerPx;
      view.glow.scale.set(glowPx, glowPx, 1);
      for (const label of [view.labelAbove, view.labelBelow]) {
        label.sprite.scale.set(label.widthPx * unitsPerPx, label.heightPx * unitsPerPx, 1);
      }
    }
  }

  dispose(): void {
    for (const view of this.views.values()) {
      view.glowMaterial.dispose();
      view.labelAbove.dispose();
      view.labelBelow.dispose();
    }
    for (const texture of this.textures) texture.dispose();
  }
}
