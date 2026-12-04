/**
 * One place for logging. Today it writes to the console; an error tracker can be
 * plugged in here later without touching callers.
 */
export function logError(context: string, error: unknown): void {
  console.error(`[astrolabe] ${context}:`, error);
}

export function logWarn(context: string, detail?: unknown): void {
  console.warn(`[astrolabe] ${context}`, detail ?? '');
}

/** Catches anything that escapes, so a stray error is logged rather than lost. */
export function installGlobalErrorHandlers(): void {
  globalThis.addEventListener('error', (event) => {
    logError('uncaught error', event.error ?? event.message);
  });
  globalThis.addEventListener('unhandledrejection', (event) => {
    logError('unhandled rejection', event.reason);
  });
}
