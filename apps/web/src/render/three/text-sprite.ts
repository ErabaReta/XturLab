import { CanvasTexture, LinearFilter, Sprite, SpriteMaterial } from 'three';
import { SCENE_PALETTE } from './palette';

/** Supersampling for crisp text on high-DPI screens. */
const TEXT_SCALE = 2;

export interface TextSpriteStyle {
  color: string;
  fontPx: number;
  weight?: number;
}

export interface TextSprite {
  sprite: Sprite;
  /** Size in CSS pixels, used to scale the sprite each time the FOV or viewport changes. */
  widthPx: number;
  heightPx: number;
  dispose(): void;
}

/** A screen-facing text label drawn into a canvas texture. Built on the slow path only. */
export function createTextSprite(text: string, style: TextSpriteStyle): TextSprite {
  const font = `${style.weight ?? 500} ${style.fontPx * TEXT_SCALE}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const padPx = 4 * TEXT_SCALE;
  let widthPx = style.fontPx * 2;
  const heightPx = Math.ceil(style.fontPx * 1.5) + 8;
  if (ctx) {
    ctx.font = font;
    widthPx = Math.ceil(ctx.measureText(text).width / TEXT_SCALE) + 8;
    canvas.width = widthPx * TEXT_SCALE;
    canvas.height = heightPx * TEXT_SCALE;
    // Resizing the canvas resets its state; set the font again.
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = SCENE_PALETTE.labelShadow;
    ctx.shadowBlur = padPx;
    ctx.fillStyle = style.color;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  const material = new SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    sizeAttenuation: false,
  });
  const sprite = new Sprite(material);
  return {
    sprite,
    widthPx,
    heightPx,
    dispose() {
      texture.dispose();
      material.dispose();
    },
  };
}
