import { validateSync } from 'class-validator';
import { IsInSaudiArabia } from './is-in-saudi-arabia.decorator';

class Probe {
  @IsInSaudiArabia()
  location: unknown;
}

function failures(location: unknown): string[] {
  const probe = new Probe();
  probe.location = location;
  return validateSync(probe).flatMap((error) =>
    Object.keys(error.constraints ?? {}),
  );
}

describe('IsInSaudiArabia', () => {
  it('accepts Riyadh and both ends of the box', () => {
    expect(failures({ lat: 24.7136, lng: 46.6753 })).toEqual([]);
    expect(failures({ lat: 16, lng: 34 })).toEqual([]);
    expect(failures({ lat: 33, lng: 56 })).toEqual([]);
  });

  it('refuses a point just outside on any side', () => {
    for (const point of [
      { lat: 15.999, lng: 46 },
      { lat: 33.001, lng: 46 },
      { lat: 24, lng: 33.999 },
      { lat: 24, lng: 56.001 },
    ]) {
      expect(failures(point)).toEqual(['isInSaudiArabia']);
    }
  });

  it('leaves values that are not points to their own checks', () => {
    expect(failures(undefined)).toEqual([]);
    expect(failures({ lat: '24', lng: 46 })).toEqual([]);
  });
});
