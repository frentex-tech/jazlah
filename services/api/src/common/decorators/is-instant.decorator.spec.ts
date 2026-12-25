import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { IsInstant } from './is-instant.decorator';

class AtDto {
  @IsInstant()
  at!: unknown;
}

const constraintsOf = async (at: unknown) =>
  (await validate(plainToInstance(AtDto, { at }))).flatMap((error) =>
    Object.keys(error.constraints ?? {}),
  );

describe('IsInstant', () => {
  it('accepts an instant with its time and zone', async () => {
    for (const value of [
      '2027-04-25T21:00:00.000Z',
      '2027-04-25T21:00Z',
      '2027-04-26T00:00:00+03:00',
    ])
      expect(await constraintsOf(value)).toEqual([]);
  });

  it('refuses a date alone, a time without a zone and anything else as isISO8601', async () => {
    for (const value of [
      '2026-12-01',
      '2026-12-01T00:00:00',
      '2027-02-30T00:00:00Z',
      'soon',
      20261201,
      null,
    ])
      expect(await constraintsOf(value)).toEqual(['isISO8601']);
  });
});
