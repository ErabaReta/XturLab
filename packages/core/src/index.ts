// The only public entry point of @core. Never import core internals from elsewhere.
export type { Result } from './result';
export { ok, err } from './result';
export * from './time';
export * from './coords';
export * from './ephemeris';
export * from './scene';
