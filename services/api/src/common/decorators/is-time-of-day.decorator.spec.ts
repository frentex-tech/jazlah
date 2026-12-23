import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { IsTimeOfDay } from './is-time-of-day.decorator';

class SlotDto {
  @IsTimeOfDay()
  start!: unknown;
}

const constraintsOf = async (start: unknown) =>
  (await validate(plainToInstance(SlotDto, { start }))).flatMap((error) =>
    Object.keys(error.constraints ?? {}),
  );

describe('IsTimeOfDay', () => {
  it('accepts 00:00 to 23:59 and refuses anything else as isTimeOfDay', async () => {
    for (const value of ['00:00', '07:30', '23:59'])
      expect(await constraintsOf(value)).toEqual([]);
    for (const value of ['24:00', '7:30', '07:60', '07:30:00', 730, null])
      expect(await constraintsOf(value)).toEqual(['isTimeOfDay']);
  });
});
