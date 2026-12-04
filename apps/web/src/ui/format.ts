import { RAD_TO_DEG, type Observer } from '@core';
import { t } from '../i18n';

// Formatting to degrees and local time happens only here, in the UI (CLAUDE.md).

const localTime = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});
const utcTime = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});
const localDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export function formatLocalTime(timeUtcMs: number): string {
  return localTime.format(timeUtcMs);
}

export function formatLocalDate(timeUtcMs: number): string {
  return localDate.format(timeUtcMs);
}

export function formatUtcTime(timeUtcMs: number): string {
  return utcTime.format(timeUtcMs);
}

function formatAngle(rad: number, positive: string, negative: string): string {
  const deg = rad * RAD_TO_DEG;
  return `${Math.abs(deg).toFixed(2)}° ${deg >= 0 ? positive : negative}`;
}

export function formatObserver(observer: Observer): string {
  return `${formatAngle(observer.latRad, t('overlay.north'), t('overlay.south'))}, ${formatAngle(
    observer.lonRad,
    t('overlay.east'),
    t('overlay.west'),
  )}`;
}

export function observerToDegrees(observer: Observer): { latDeg: number; lonDeg: number } {
  return { latDeg: observer.latRad * RAD_TO_DEG, lonDeg: observer.lonRad * RAD_TO_DEG };
}
