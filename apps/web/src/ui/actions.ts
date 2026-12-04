/** What the UI can ask the app to do. Passed in as props so ui/ never imports app/. */
export interface UiActions {
  useDeviceLocation(): void;
  useManualLocation(latDeg: number, lonDeg: number): void;
  reportError(context: string, error: unknown): void;
}
