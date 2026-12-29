import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { IsTimeOfDay } from '@common/decorators/is-time-of-day.decorator';

/** One slot in a write (§3.6): Riyadh `HH:mm` on 15-minute steps, and its seats. */
export class VisitSlotDto {
  @ApiProperty({
    example: '09:00',
    description:
      'Start, Riyadh time, `HH:mm` on a 15-minute step (`HH:00`, `HH:15`, `HH:30`, `HH:45`).',
  })
  @IsTimeOfDay()
  start!: string;

  @ApiProperty({
    example: '12:00',
    description:
      'End, Riyadh time, `HH:mm` on a 15-minute step, after `start`.',
  })
  @IsTimeOfDay()
  end!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 500,
    example: 20,
    description: 'Visitors the slot takes, 1 to 500.',
  })
  @IsInt()
  @Min(1)
  @Max(500)
  capacity!: number;
}
