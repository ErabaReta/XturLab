/**
 * The simulated clock. All astronomy reads time from here, never from the system clock,
 * so the time slider, fixed-time tests and a future game master can drive it.
 *
 * Sim time at real instant `realNowUtcMs`:
 *   simEpochUtcMs + (realNowUtcMs - realEpochUtcMs) * timeRate
 */
export interface SimClock {
  /** Sim time (Unix ms, UTC) at the anchor instant. */
  readonly simEpochUtcMs: number;
  /** Real time (Unix ms, UTC) at the anchor instant. */
  readonly realEpochUtcMs: number;
  /** 1 = real time, 0 = paused, 60 = one minute per second, negative = backwards. */
  readonly timeRate: number;
}

export function simTimeUtcMs(clock: SimClock, realNowUtcMs: number): number {
  return clock.simEpochUtcMs + (realNowUtcMs - clock.realEpochUtcMs) * clock.timeRate;
}

/** A clock that follows real time from the given real instant. */
export function realTimeClock(realNowUtcMs: number): SimClock {
  return { simEpochUtcMs: realNowUtcMs, realEpochUtcMs: realNowUtcMs, timeRate: 1 };
}
