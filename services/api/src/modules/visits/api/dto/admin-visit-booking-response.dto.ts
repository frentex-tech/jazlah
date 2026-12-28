import { ApiProperty } from '@nestjs/swagger';
import { PaymentResponseDto } from '@modules/payments';
import { VendorVisitBookingResponseDto } from './vendor-visit-booking-response.dto';
import { VisitBookingVendorResponseDto } from './visit-booking-vendor-response.dto';

/** A booking as admins see it (visits.md §3.4): the vendor view plus `vendor` and `payment`, with no actions. */
export class AdminVisitBookingResponseDto extends VendorVisitBookingResponseDto {
  @ApiProperty({
    type: VisitBookingVendorResponseDto,
    description: 'The vendor visited.',
  })
  vendor!: VisitBookingVendorResponseDto;

  @ApiProperty({
    type: PaymentResponseDto,
    nullable: true,
    description:
      'The latest online attempt; null for a free or wallet booking.',
  })
  payment!: PaymentResponseDto | null;
}
