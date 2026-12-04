import { describe, expect, it } from 'vitest';
import { utcMsToJ2000Days, utcMsToJulianDate } from './julian';
import { realTimeClock, simTimeUtcMs } from './sim-clock';

describe('SimClock', () => {
  const t0 = Date.parse('2026-06-21T12:00:00Z');

  it('follows real time at rate 1', () => {
    const clock = realTimeClock(t0);
    expect(simTimeUtcMs(clock, t0 + 5_000)).toBe(t0 + 5_000);
  });

  it('stays still when paused', () => {
    const clock = { simEpochUtcMs: t0, realEpochUtcMs: 1_000, timeRate: 0 };
    expect(simTimeUtcMs(clock, 99_999)).toBe(t0);
  });

  it('scales and reverses', () => {
    const clock = { simEpochUtcMs: t0, realEpochUtcMs: 0, timeRate: -60 };
    expect(simTimeUtcMs(clock, 1_000)).toBe(t0 - 60_000);
  });
});

describe('Julian dates', () => {
  it('J2000.0 is 2000-01-01T12:00:00Z = JD 2451545.0 (Meeus ch. 7)', () => {
    const j2000 = Date.parse('2000-01-01T12:00:00Z');
    expect(utcMsToJ2000Days(j2000)).toBe(0);
    expect(utcMsToJulianDate(j2000)).toBe(2_451_545.0);
  });

  it('1957-10-04.81 = JD 2436116.31 (Meeus example 7.a)', () => {
    // 0.81 day = 19:26:24 UT.
    const sputnik = Date.parse('1957-10-04T19:26:24Z');
    expect(utcMsToJulianDate(sputnik)).toBeCloseTo(2_436_116.31, 6);
  });
});
