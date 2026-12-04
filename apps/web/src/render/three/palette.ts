/**
 * Scene colors. UI tokens live in ui/styles; these are for the WebGL scene only,
 * kept in one place so red night mode (phase 8) can swap the whole palette.
 */
export const SCENE_PALETTE = {
  skyNight: 0x05070d,
  skyDay: 0x16263f,
  ground: 0x0d1410,
  groundOpacity: 0.62,
  horizon: 0x8fb3ff,
  cardinal: '#c9d6f2',
  cardinalNorth: '#ff9d8a',
  label: '#e7ecf7',
  labelMuted: '#9aa6c0',
  labelShadow: 'rgba(0,0,0,0.85)',
  sunCore: 'rgba(255,250,235,1)',
  sunGlow: 'rgba(255,196,92,',
  moonCore: 'rgba(240,244,255,1)',
  moonGlow: 'rgba(170,190,230,',
} as const;
