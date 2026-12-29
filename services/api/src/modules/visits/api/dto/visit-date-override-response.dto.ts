import { ApiProperty } from '@nestjs/swagger';
import { VisitSlotResponseDto } from './visit-slot-response.dto';

/** A vendor's date override (§3.6). */
export class VisitDateOverrideResponseDto {
  @ApiProperty({
    example: '2027-01-14',
    description: 'The Riyadh day, `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({ example: true, description: 'True: no visits that day.' })
  closed!: boolean;

  @ApiProperty({
    type: [VisitSlotResponseDto],
    description: 'The day’s slots instead of the weekday’s; empty when closed.',
  })
  slots!: VisitSlotResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 2,
    description:
      'Active bookings that day whose start is not one of these slots any more: they stay, and the vendor cancels them one by one if needed.',
  })
  keptBookings!: number;
}
