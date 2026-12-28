import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VisitBookingCustomerResponseDto } from './visit-booking-customer-response.dto';
import { VisitBookingAnimalResponseDto } from './visit-booking-animal-response.dto';
import { VisitBookingFieldsResponseDto } from './visit-booking-fields-response.dto';

/** A booking as its vendor sees it (visits.md §3.4, `VendorVisitBookingResponseDto`). */
export class VendorVisitBookingResponseDto extends VisitBookingFieldsResponseDto {
  @ApiProperty({
    type: VisitBookingCustomerResponseDto,
    description: 'Who booked.',
  })
  customer!: VisitBookingCustomerResponseDto;

  @ApiProperty({
    example: true,
    description:
      'Whether the fee was paid, even if refunded later (`refundStatus` shows that).',
  })
  feePaid!: boolean;

  @ApiProperty({
    enum: ['check_in', 'no_show', 'cancel'],
    enumName: 'VisitBookingVendorAction',
    isArray: true,
    example: ['check_in', 'cancel'],
    description: 'What the vendor can do now; always empty in the admin view.',
  })
  allowedActions!: ('check_in' | 'no_show' | 'cancel')[];

  @ApiPropertyOptional({
    type: [VisitBookingAnimalResponseDto],
    description:
      'The animals registered from this booking, oldest first, cancelled ones included; `[]` before any. Always sent on the booking detail; absent in list rows. Optional in the schema only so clients built before it still compile.',
  })
  animals?: VisitBookingAnimalResponseDto[];
}
