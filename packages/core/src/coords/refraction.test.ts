import { Refraction } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { DEG_TO_RAD, RAD_TO_DEG } from './angles';
import { refractAltitudeRad, refractionLiftRad } from './refraction';

describe('refraction vs JPL Horizons (APPARENT=REFRACTED minus APPARENT=AIRLESS)', () => {
  /*
   * Reference: JPL Horizons API, queried 2026-12-04, QUANTITIES='4', same sites and times as
   * astronomy-engine-ephemeris.test.ts. Airless and refracted elevations of the same instant.
   * Only altitudes > 1° are compared: below that Horizons does not taper the lift
   * (it reports a constant ≈0.647° for any negative altitude), which is not physical.
   * Tolerance 1″ (Horizons rounds to 1e-9°; the formula is the same Sæmundsson one).
   */
  const cases = [
    { label: 'Sun, Greenwich 2026-06-21 12:00', airless: 61.956727502, refracted: 61.965756755 },
    { label: 'Sun, Paranal 2026-07-10 16:00', airless: 41.825700431, refracted: 41.844583082 },
    { label: 'Moon, Paranal 2026-07-10 16:00', airless: 23.007121878, refracted: 23.046488696 },
    { label: 'Moon, Greenwich 2026-06-21 12:00', airless: 2.137571481, refracted: 2.410952086 },
  ];

  it.each(cases)('$label', ({ airless, refracted }) => {
    const gotDeg = refractAltitudeRad(airless * DEG_TO_RAD) * RAD_TO_DEG;
    expect(Math.abs(gotDeg - refracted) * 3600).toBeLessThan(1);
  });
});

describe('refraction vs astronomy-engine "normal" model, across the whole sky', () => {
  it('matches to 1e-9° from nadir to zenith', () => {
    for (let altDeg = -90; altDeg <= 90; altDeg += 0.25) {
      const ours = refractionLiftRad(altDeg * DEG_TO_RAD) * RAD_TO_DEG;
      expect(ours).toBeCloseTo(Refraction('normal', altDeg), 9);
    }
  });

  it('lifts an object at true altitude −34′ to about the apparent horizon', () => {
    // The standard horizon refraction used for rise/set times is 34′ (USNO; Meeus ch. 15).
    // Eq. 16.4 takes the TRUE altitude, so evaluate it at −34′ and expect ≈34′ of lift.
    const liftArcmin = refractionLiftRad((-34 / 60) * DEG_TO_RAD) * RAD_TO_DEG * 60;
    expect(Math.abs(liftArcmin - 34)).toBeLessThan(0.5);
  });

  it('is zero at the nadir and continuous at -1°', () => {
    expect(refractionLiftRad(-Math.PI / 2)).toBe(0);
    const justAbove = refractionLiftRad(-0.999999 * DEG_TO_RAD);
    const justBelow = refractionLiftRad(-1.000001 * DEG_TO_RAD);
    expect(Math.abs(justAbove - justBelow)).toBeLessThan(1e-8);
  });
});
