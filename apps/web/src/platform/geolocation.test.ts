import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  distanceKm,
  getCurrentPosition,
  queryGeolocationPermission,
  watchPosition,
} from './geolocation';

type Success = (p: unknown) => void;
type Failure = (e: { code: number }) => void;

function position(latitude: number, longitude: number, altitude: number | null = null) {
  return { coords: { latitude, longitude, altitude } };
}

// Deliberately partial mocks: only the members the code under test calls.
function stubGeolocation(geolocation: Record<string, unknown> | undefined, extra: object = {}) {
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('navigator', { geolocation, ...extra });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getCurrentPosition', () => {
  it('returns the fix, converting altitude to km', async () => {
    stubGeolocation({
      getCurrentPosition: (ok: Success) => ok(position(48.85, 2.35, 35)),
    });
    expect(await getCurrentPosition()).toEqual({
      ok: true,
      value: { latDeg: 48.85, lonDeg: 2.35, altKm: 0.035 },
    });
  });

  it('defaults missing altitude to sea level', async () => {
    stubGeolocation({ getCurrentPosition: (ok: Success) => ok(position(1, 2)) });
    const result = await getCurrentPosition();
    expect(result.ok && result.value.altKm).toBe(0);
  });

  it.each([
    [1, 'denied'],
    [2, 'unavailable'],
    [3, 'timeout'],
  ])('maps error code %i to %s', async (code, reason) => {
    stubGeolocation({
      getCurrentPosition: (_ok: Success, fail?: Failure | null) => fail?.({ code }),
    });
    expect(await getCurrentPosition()).toEqual({ ok: false, reason });
  });

  it('reports unsupported when the API is missing', async () => {
    stubGeolocation(undefined);
    expect(await getCurrentPosition()).toEqual({ ok: false, reason: 'unsupported' });
  });

  it('reports insecure on plain http (browsers block geolocation there)', async () => {
    stubGeolocation({ getCurrentPosition: vi.fn() });
    vi.stubGlobal('isSecureContext', false);
    expect(await getCurrentPosition()).toEqual({ ok: false, reason: 'insecure' });
  });

  it('never throws, even if the browser does', async () => {
    stubGeolocation({
      getCurrentPosition: () => {
        throw new Error('boom');
      },
    });
    expect(await getCurrentPosition()).toEqual({ ok: false, reason: 'unavailable' });
  });
});

describe('queryGeolocationPermission', () => {
  it('returns the Permissions API state', async () => {
    stubGeolocation({}, { permissions: { query: async () => ({ state: 'granted' }) } });
    expect(await queryGeolocationPermission()).toBe('granted');
  });

  it('returns unknown when the Permissions API is missing or fails', async () => {
    stubGeolocation({});
    expect(await queryGeolocationPermission()).toBe('unknown');
    stubGeolocation({}, { permissions: { query: () => Promise.reject(new Error('no')) } });
    expect(await queryGeolocationPermission()).toBe('unknown');
  });
});

describe('watchPosition jitter filter', () => {
  it('reports only moves of at least 1 km', () => {
    let emit: Success = () => {};
    const clearWatch = vi.fn();
    stubGeolocation({
      watchPosition: (ok: Success) => {
        emit = ok;
        return 7;
      },
      clearWatch,
    });
    const onMove = vi.fn();
    const stop = watchPosition({ latDeg: 0, lonDeg: 0, altKm: 0 }, onMove);
    emit(position(0.001, 0)); // ≈ 111 m
    expect(onMove).not.toHaveBeenCalled();
    emit(position(0.01, 0)); // ≈ 1.11 km
    expect(onMove).toHaveBeenCalledTimes(1);
    stop();
    expect(clearWatch).toHaveBeenCalledWith(7);
  });
});

describe('distanceKm', () => {
  it('one degree of latitude is about 111.2 km on the mean sphere', () => {
    // 2π · 6371.0088 / 360 = 111.195 km.
    expect(
      distanceKm({ latDeg: 0, lonDeg: 0, altKm: 0 }, { latDeg: 1, lonDeg: 0, altKm: 0 }),
    ).toBeCloseTo(111.195, 2);
  });
});
