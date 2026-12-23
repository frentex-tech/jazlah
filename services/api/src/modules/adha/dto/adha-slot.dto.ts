import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { IsTimeOfDay } from '@common/decorators/is-time-of-day.decorator';

/** One booking slot of a season day, as the admin sends it; identified by its day and `start`. */
export class AdhaSlotDto {
  @ApiProperty({
    example: '07:00',
    description:
      'Start, Riyadh time, `HH:mm` (VALIDATION_FAILED `isTimeOfDay`). A slot sent again with the same day and start keeps its id and bookings.',
  })
  @IsTimeOfDay()
  start!: string;

  @ApiProperty({
    example: '11:00',
    description:
      'End, Riyadh time, `HH:mm`, after `start` (`endBeforeStart`); slots of one day may not overlap (`overlaps` on `days.<i>.slots.<j>`).',
  })
  @IsTimeOfDay()
  end!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 10_000,
    example: 30,
    description:
      'Carcasses each vendor can take in this slot, 1 to 10000. Below what one vendor has already booked: ADHA_CAPACITY_BELOW_BOOKED.',
  })
  @IsInt()
  @Min(1)
  @Max(10_000)
  capacity!: number;
}
