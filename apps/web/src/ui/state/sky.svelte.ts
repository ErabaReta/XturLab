import { realTimeClock, type Observer, type SimClock } from '@core';

/**
 * Shared app state (slow-changing only). The app writes it; the UI reads it.
 * Per-frame data (camera, positions) never goes here.
 */

const LOCATION_ISSUES = ['denied', 'unavailable', 'timeout', 'unsupported', 'insecure'] as const;
export type LocationIssue = (typeof LOCATION_ISSUES)[number];

export function asLocationIssue(reason: string): LocationIssue {
  return (LOCATION_ISSUES as readonly string[]).includes(reason)
    ? (reason as LocationIssue)
    : 'unavailable';
}

export type AppPhase =
  /** Starting up, checking saved location and permissions. */
  | 'starting'
  /** No location yet: the location sheet is shown. */
  | 'needLocation'
  /** Waiting for the device's position. */
  | 'locating'
  | 'ready';

export type RenderStatus = 'ok' | 'webglUnavailable' | 'contextLost';

/** Raw (not deep-proxied): replaced as a whole, and read by the frame loop. */
class ClockState {
  // Replaced by the app with the real time at startup; 0 is never shown.
  clock = $state.raw<SimClock>(realTimeClock(0));
  /** Sim time for display, refreshed about once a second. */
  displayTimeUtcMs = $state(0);
}

class ObserverState {
  observer = $state.raw<Observer | null>(null);
}

export const clockState = new ClockState();
export const observerState = new ObserverState();

export const statusState = $state<{
  phase: AppPhase;
  locationIssue: LocationIssue | null;
  render: RenderStatus;
  /** User asked to change location while one is already set. */
  locationSheetOpen: boolean;
}>({
  phase: 'starting',
  locationIssue: null,
  render: 'ok',
  locationSheetOpen: false,
});
