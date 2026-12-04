/**
 * Architecture rules from CLAUDE.md, enforced in CI with `pnpm lint:deps`.
 *
 *   ui ──► ui/state, i18n, @core      render ──► @core
 *   input ──► @core, platform          platform ──► @core
 *   app ──► everything (wiring)        @core ──► nothing app-specific
 */
const WEB = '^apps/web/src';
// pnpm resolves to node_modules/.pnpm/<name>@<v>/node_modules/<name>/, so this matches both layouts.
const pkg = (name) => `node_modules/(@types/)?${name}/`;

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'core-is-pure',
      comment: '@core runs in a Web Worker and in Node: no app code, Three.js or Svelte.',
      severity: 'error',
      from: { path: '^packages/core' },
      to: { path: ['^apps/', pkg('three'), pkg('svelte'), pkg('valibot')] },
    },
    {
      name: 'core-only-via-index',
      comment: 'Import @core from its index, never its internal files.',
      severity: 'error',
      from: { path: '^apps/' },
      to: { path: '^packages/core/src/', pathNot: '^packages/core/src/index\\.ts$' },
    },
    {
      name: 'astronomy-engine-behind-ephemeris',
      comment: 'astronomy-engine is only used by core/ephemeris (tests may compare against it).',
      severity: 'error',
      from: { pathNot: ['^packages/core/src/ephemeris/', '\\.test\\.ts$'] },
      to: { path: pkg('astronomy-engine') },
    },
    {
      name: 'three-only-in-render-three',
      severity: 'error',
      from: { pathNot: `${WEB}/render/three/` },
      to: { path: pkg('three') },
    },
    {
      name: 'render-draws-only',
      comment: 'render/ receives SkyObject[] and CameraState. Nothing else.',
      severity: 'error',
      from: { path: `${WEB}/render/` },
      to: { path: `${WEB}/(ui|input|app|platform|workers|i18n)/` },
    },
    {
      name: 'input-outputs-camera-state',
      severity: 'error',
      from: { path: `${WEB}/input/` },
      to: { path: `${WEB}/(ui|render|app|workers)/` },
    },
    {
      name: 'ui-reads-state-only',
      comment: 'ui/ never imports render, input, platform or app. Actions come in as props.',
      severity: 'error',
      from: { path: `${WEB}/ui/` },
      to: { path: [`${WEB}/(render|input|platform|app|workers)/`, pkg('three')] },
    },
    {
      name: 'platform-is-a-leaf',
      severity: 'error',
      from: { path: `${WEB}/platform/` },
      to: { path: `${WEB}/(ui|render|input|app|workers)/` },
    },
    {
      name: 'modules-only-via-index',
      comment: 'Import another module through its index.ts, not its internal files.',
      severity: 'error',
      from: { path: `${WEB}/([^/]+)/` },
      to: {
        path: `${WEB}/[^/]+/`,
        pathNot: [`${WEB}/$1/`, '/index\\.ts$', `${WEB}/ui/App\\.svelte$`],
      },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: {
      path: [
        '(^|/)dist/',
        '(^|/)e2e/',
        'playwright\\.config\\.ts$',
        'vite\\.config\\.ts$',
        'svelte\\.config\\.js$',
      ],
    },
    tsConfig: { fileName: 'tsconfig.base.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'svelte', 'browser', 'default', 'types'],
      extensions: ['.ts', '.js', '.svelte', '.json'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
  },
};
