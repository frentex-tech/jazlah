import { ApiProperty } from '@nestjs/swagger';
import { VendorVisitBookingResponseDto } from './vendor-visit-booking-response.dto';

/** One page of the vendor’s visit bookings, `startsAt` ascending. */
export class VendorVisitBookingPageResponseDto {
  @ApiProperty({
    type: [VendorVisitBookingResponseDto],
    description: 'The bookings on this page.',
  })
  items!: VendorVisitBookingResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'WyIyMDI3LTAxLTA3VDEzOjAwOjAwLjAwMFoiLCIwYjhmIl0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
