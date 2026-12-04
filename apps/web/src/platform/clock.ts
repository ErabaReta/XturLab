/**
 * The only place that reads the real wall clock. Everything else reads SimClock.
 * eslint's no-restricted-syntax rule enforces this.
 */
export function realNowUtcMs(): number {
  return Date.now();
}
