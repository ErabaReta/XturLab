import { Body, Equator, Horizon, MakeTime, Observer as AeObserver } from 'astronomy-engine';
import { DEG_TO_RAD, RAD_TO_DEG, wrapTwoPi } from '../coords/angles';
import type { Horizontal } from '../coords/horizontal';
import type { Observer } from '../coords/observer';
import { utcMsToJ2000Days } from '../time/julian';
import type { Ephemeris, EphemerisBody } from './ephemeris';

const AE_BODY: Record<EphemerisBody, Body> = {
  sun: Body.Sun,
  moon: Body.Moon,
};

/** Ephemeris backed by astronomy-engine (VSOP87 / ELP-based, ±1′ class accuracy). */
export class AstronomyEngineEphemeris implements Ephemeris {
  horizontal(body: EphemerisBody, timeUtcMs: number, observer: Observer): Horizontal {
    const time = MakeTime(utcMsToJ2000Days(timeUtcMs));
    const aeObserver = new AeObserver(
      observer.latRad * RAD_TO_DEG,
      observer.lonRad * RAD_TO_DEG,
      observer.altKm * 1000,
    );
    // ofdate=true: true equator and equinox of date, which Horizon() requires.
    // aberration=true: apparent position, as seen by the observer.
    const equatorial = Equator(AE_BODY[body], time, aeObserver, true, true);
    // No refraction argument: airless.
    const hor = Horizon(time, aeObserver, equatorial.ra, equatorial.dec);
    return {
      altRad: hor.altitude * DEG_TO_RAD,
      azRad: wrapTwoPi(hor.azimuth * DEG_TO_RAD),
    };
  }
}
