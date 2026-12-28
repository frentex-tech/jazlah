import { ApiProperty } from '@nestjs/swagger';
import { VisitSlotDayResponseDto } from './visit-slot-day-response.dto';

/** A vendor's bookable days (§5.1). */
export class PublicVisitSlotsResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060',
    description: 'The vendor.',
  })
  vendorId!: string;

  @ApiProperty({
    type: 'integer',
    example: 5000,
    description:
      'The visit fee per booking in halalas, VAT included; 0: free, no payment step.',
  })
  visitFeeHalalas!: number;

  @ApiProperty({
    example: true,
    description:
      'Whether a paid fee comes off the price of an animal registered from the visit, once.',
  })
  feeCreditAvailable!: boolean;

  @ApiProperty({
    type: 'integer',
    example: 10,
    description: 'Most visitors in one booking.',
  })
  maxVisitorsPerBooking!: number;

  @ApiProperty({
    type: [VisitSlotDayResponseDto],
    description: 'The days asked for, from today to the booking horizon.',
  })
  days!: VisitSlotDayResponseDto[];
}
