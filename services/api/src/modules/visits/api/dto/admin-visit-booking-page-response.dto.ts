import { ApiProperty } from '@nestjs/swagger';
import { AdminVisitBookingResponseDto } from './admin-visit-booking-response.dto';

/** One page of visit bookings, `startsAt` ascending. */
export class AdminVisitBookingPageResponseDto {
  @ApiProperty({
    type: [AdminVisitBookingResponseDto],
    description: 'The bookings on this page.',
  })
  items!: AdminVisitBookingResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'WyIyMDI3LTAxLTA3VDEzOjAwOjAwLjAwMFoiLCIwYjhmIl0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
