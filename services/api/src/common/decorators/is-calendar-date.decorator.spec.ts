import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { IsCalendarDate } from './is-calendar-date.decorator';

class DayDto {
  @IsCalendarDate()
  date!: unknown;
}

const constraintsOf = async (date: unknown) =>
  (await validate(plainToInstance(DayDto, { date }))).flatMap((error) =>
    Object.keys(error.constraints ?? {}),
  );

describe('IsCalendarDate', () => {
  it('accepts a real day and refuses anything else as isCalendarDate', async () => {
    expect(await constraintsOf('2027-05-16')).toEqual([]);
    expect(await constraintsOf('2028-02-29')).toEqual([]);
    for (const value of [
      '2027-02-29',
      '2027-5-16',
      '2027-05-16T00:00',
      20270516,
      null,
    ])
      expect(await constraintsOf(value)).toEqual(['isCalendarDate']);
  });
});
