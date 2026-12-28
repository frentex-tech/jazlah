import { ApiProperty } from '@nestjs/swagger';
import { VisitBookingResponseDto } from './visit-booking-response.dto';

/** One page of the customer’s visit bookings. */
export class VisitBookingPageResponseDto {
  @ApiProperty({
    type: [VisitBookingResponseDto],
    description: 'The bookings on this page.',
  })
  items!: VisitBookingResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'WyIyMDI3LTAxLTA3VDEzOjAwOjAwLjAwMFoiLCIwYjhmIl0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
