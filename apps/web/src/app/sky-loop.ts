import { buildScene, simTimeUtcMs, type Ephemeris, type Observer } from '@core';
import type { CameraController } from '../input';
import { logError, realNowUtcMs } from '../platform';
import type { Renderer } from '../render';
import { clockState, observerState } from '../ui/state';

/** Sun and Moon move < 0.01°/s across the sky: recomputing once a second is plenty. */
const SCENE_INTERVAL_MS = 1000;
/** A long gap (tab in background) should not turn into one huge inertia step. */
const MAX_FRAME_DT_MS = 100;

/** Starts the per-frame loop. Returns a stop function. */
export function startSkyLoop(
  renderer: Renderer,
  controller: CameraController,
  ephemeris: Ephemeris,
): () => void {
  let lastFrameMs: number | null = null;
  let lastSceneRealMs = Number.NEGATIVE_INFINITY;
  let lastObserver: Observer | null = null;

  const updateScene = (realNowMs: number): void => {
    lastSceneRealMs = realNowMs;
    const timeUtcMs = simTimeUtcMs(clockState.clock, realNowMs);
    clockState.displayTimeUtcMs = timeUtcMs;
    const observer = observerState.observer;
    lastObserver = observer;
    if (!observer) {
      renderer.setObjects([]);
      return;
    }
    renderer.setObjects(
      buildScene(ephemeris, timeUtcMs, observer, (id, reason) =>
        logError(`position of ${id}`, reason),
      ),
    );
  };

  renderer.setAnimationLoop((frameMs) => {
    // Never throw out of the loop: one bad frame must not stop the sky.
    try {
      const dtMs = lastFrameMs === null ? 0 : Math.min(MAX_FRAME_DT_MS, frameMs - lastFrameMs);
      lastFrameMs = frameMs;
      const realNowMs = realNowUtcMs();
      if (
        realNowMs - lastSceneRealMs >= SCENE_INTERVAL_MS ||
        observerState.observer !== lastObserver
      ) {
        updateScene(realNowMs);
      }
      renderer.render(controller.update(dtMs));
    } catch (e) {
      logError('frame', e);
    }
  });

  return () => renderer.setAnimationLoop(null);
}
