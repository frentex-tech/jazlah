import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentResponseDto } from '@modules/payments';
import { VisitBookingAnimalResponseDto } from './visit-booking-animal-response.dto';
import { VisitBookingFieldsResponseDto } from './visit-booking-fields-response.dto';
import { VisitBookingVendorResponseDto } from './visit-booking-vendor-response.dto';
import { VisitFarmResponseDto } from './visit-farm-response.dto';

/** A booking as its customer sees it (visits.md §3.4, `VisitBookingResponseDto`). */
export class VisitBookingResponseDto extends VisitBookingFieldsResponseDto {
  @ApiProperty({
    type: VisitBookingVendorResponseDto,
    description: 'The vendor visited.',
  })
  vendor!: VisitBookingVendorResponseDto;

  @ApiProperty({
    type: VisitFarmResponseDto,
    nullable: true,
    description:
      'The vendor’s farm now, with its arrival notes; `phone` only while the booking is `pending_payment`, `booked` or `checked_in`. Null only if the vendor removed the farm later.',
  })
  farm!: VisitFarmResponseDto | null;

  @ApiProperty({
    type: PaymentResponseDto,
    nullable: true,
    description:
      'The latest online attempt; null for a free or wallet booking. While `pending_payment`, `nextAction.redirectUrl` opens the hosted page.',
  })
  payment!: PaymentResponseDto | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description:
      'Until when the seats are held for the payment; set only while `pending_payment`.',
  })
  paymentExpiresAt!: Date | null;

  @ApiProperty({
    example: '2027-01-06T13:00:00.000Z',
    description:
      'A cancel until then refunds the whole fee (`startsAt` − 24 h).',
  })
  freeCancelUntil!: Date;

  @ApiProperty({
    enum: ['pay', 'cancel'],
    enumName: 'VisitBookingCustomerAction',
    isArray: true,
    example: ['cancel'],
    description: 'What the customer can do now.',
  })
  allowedActions!: ('pay' | 'cancel')[];

  @ApiPropertyOptional({
    type: [VisitBookingAnimalResponseDto],
    description:
      'The animals registered from this booking, oldest first, cancelled ones included; `[]` before any. Always sent on the booking detail; absent in list rows. Optional in the schema only so clients built before it still compile.',
  })
  animals?: VisitBookingAnimalResponseDto[];
}
