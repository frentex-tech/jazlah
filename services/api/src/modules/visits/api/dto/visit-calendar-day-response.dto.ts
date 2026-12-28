import { ApiProperty } from '@nestjs/swagger';
import { VisitCalendarSlotResponseDto } from './visit-calendar-slot-response.dto';

/** A day of the vendor calendar (§5.3). */
export class VisitCalendarDayResponseDto {
  @ApiProperty({
    example: '2027-01-07',
    description: 'The Riyadh day, `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    enum: ['date', 'weekday', 'default'],
    example: 'weekday',
    description:
      'What decided the day’s slots: a date override, a weekday override or the admin default.',
  })
  source!: 'date' | 'weekday' | 'default';

  @ApiProperty({ example: false, description: 'True: no visits that day.' })
  closed!: boolean;

  @ApiProperty({
    type: [VisitCalendarSlotResponseDto],
    description: 'The day’s slots in time order; empty when closed.',
  })
  slots!: VisitCalendarSlotResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      'Active bookings whose start is not one of the day’s slots any more.',
  })
  keptBookings!: number;

  @ApiProperty({
    type: 'integer',
    example: 4,
    description:
      'The day’s active bookings that reached «مؤكدة», kept ones included.',
  })
  bookings!: number;
}
