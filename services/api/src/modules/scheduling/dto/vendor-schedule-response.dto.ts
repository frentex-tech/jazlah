import { ApiProperty } from '@nestjs/swagger';
import { VendorScheduleDayResponseDto } from './vendor-schedule-day-response.dto';

/** A vendor’s own schedule: its week and each day of the booking horizon. */
export class VendorScheduleResponseDto {
  @ApiProperty({
    type: 'array',
    items: { type: 'integer' },
    example: [5],
    description:
      'The weekdays the store does not work, 0 Sunday to 6 Saturday.',
  })
  closedWeekdays!: readonly number[];

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 20,
    description:
      'The orders a day the store set for itself; null: up to `maxOrdersPerDay`.',
  })
  ordersPerDay!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 50,
    description: 'The most `ordersPerDay` can be: the limit the admin set.',
  })
  maxOrdersPerDay!: number;

  @ApiProperty({
    type: [VendorScheduleDayResponseDto],
    description: 'Every day of the booking horizon from today.',
  })
  days!: VendorScheduleDayResponseDto[];
}
