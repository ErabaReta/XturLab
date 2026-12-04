import { DEG_TO_RAD, observerFromDegrees, type Observer } from '@core';
import {
  distanceKm,
  getCurrentPosition,
  MIN_MOVE_KM,
  watchPosition,
  type GeoFix,
} from '../platform';
import { asLocationIssue, observerState, statusState } from '../ui/state';
import { saveObserver } from './persistence';

let stopWatch: (() => void) | null = null;

function setObserver(observer: Observer): void {
  observerState.observer = observer;
  statusState.phase = 'ready';
  statusState.locationIssue = null;
  statusState.locationSheetOpen = false;
  saveObserver(observer);
}

function fixOf(observer: Observer): GeoFix {
  return {
    latDeg: observer.latRad / DEG_TO_RAD,
    lonDeg: observer.lonRad / DEG_TO_RAD,
    altKm: observer.altKm,
  };
}

function followDevice(from: GeoFix): void {
  stopWatch?.();
  stopWatch = watchPosition(from, (fix) => {
    // Only follow the device while the user is using GPS, not a manual location.
    if (observerState.observer?.source !== 'gps') return;
    setObserver(observerFromDegrees(fix.latDeg, fix.lonDeg, fix.altKm, 'gps'));
  });
}

/** Gets the device position. Prompts if needed, so call it from a tap (or when already granted). */
export async function useDeviceLocation(): Promise<void> {
  const hadObserver = observerState.observer !== null;
  if (!hadObserver) statusState.phase = 'locating';
  const result = await getCurrentPosition();
  if (!result.ok) {
    statusState.locationIssue = asLocationIssue(result.reason);
    if (!hadObserver) statusState.phase = 'needLocation';
    return;
  }
  const fix = result.value;
  const current = observerState.observer;
  // Skip sub-kilometre updates of an existing GPS position: no visible change.
  const negligible = current?.source === 'gps' && distanceKm(fixOf(current), fix) < MIN_MOVE_KM;
  if (!negligible) setObserver(observerFromDegrees(fix.latDeg, fix.lonDeg, fix.altKm, 'gps'));
  else statusState.locationSheetOpen = false;
  followDevice(fix);
}

export function useManualLocation(latDeg: number, lonDeg: number): void {
  stopWatch?.();
  stopWatch = null;
  setObserver(observerFromDegrees(latDeg, lonDeg, 0, 'manual'));
}
