import { AstronomyEngineEphemeris, realTimeClock } from '@core';
import { mount } from 'svelte';
import { t } from '../i18n';
import { DragController } from '../input';
import {
  installGlobalErrorHandlers,
  logError,
  observeViewport,
  prefersReducedMotion,
  queryGeolocationPermission,
  realNowUtcMs,
} from '../platform';
import { ThreeRenderer } from '../render/three';
import App from '../ui/App.svelte';
import { clockState, observerState, statusState } from '../ui/state';
import { useDeviceLocation, useManualLocation } from './location';
import { loadSettings } from './persistence';
import { startSkyLoop } from './sky-loop';

const DEG = Math.PI / 180;

/** Wires core, renderer, input, platform and UI together. The only place that knows them all. */
export function createApp(canvas: HTMLCanvasElement, uiTarget: HTMLElement): void {
  installGlobalErrorHandlers();
  clockState.clock = realTimeClock(realNowUtcMs());
  clockState.displayTimeUtcMs = clockState.clock.simEpochUtcMs;

  canvas.setAttribute('aria-label', t('sky.label'));

  mount(App, {
    target: uiTarget,
    props: {
      actions: {
        useDeviceLocation: () => void useDeviceLocation(),
        useManualLocation,
        reportError: logError,
      },
    },
  });

  const renderer = new ThreeRenderer({
    bodies: {
      name: (kind) => t(kind === 'sun' ? 'body.sun' : 'body.moon'),
      belowHorizon: t('sky.belowHorizon'),
    },
    cardinals: { n: t('cardinal.n'), e: t('cardinal.e'), s: t('cardinal.s'), w: t('cardinal.w') },
  });
  const mounted = renderer.mount(canvas, {
    onContextLost: () => (statusState.render = 'contextLost'),
    onContextRestored: () => (statusState.render = 'ok'),
  });

  void initLocation();

  if (!mounted.ok) {
    statusState.render = 'webglUnavailable';
    return;
  }

  const controller = new DragController({
    // Start facing the horizon to the south, a little above it.
    initial: { azRad: 180 * DEG, altRad: 15 * DEG, fovRad: 70 * DEG },
    inertia: !prefersReducedMotion(),
  });
  controller.attach(canvas);
  observeViewport(canvas, ({ widthPx, heightPx, devicePixelRatio }) =>
    renderer.resize(widthPx, heightPx, devicePixelRatio),
  );
  startSkyLoop(renderer, controller, new AstronomyEngineEphemeris());
}

/**
 * Saved location first (instant sky). Then, only if permission was already granted,
 * refresh from the device silently. Never prompts on load (CLAUDE.md).
 */
async function initLocation(): Promise<void> {
  const saved = loadSettings().observer;
  if (saved) {
    observerState.observer = saved;
    statusState.phase = 'ready';
  }
  const permission = await queryGeolocationPermission();
  if (permission === 'granted' && saved?.source !== 'manual') {
    await useDeviceLocation();
  } else if (!saved) {
    statusState.phase = 'needLocation';
  }
}
