import { ApiProperty } from '@nestjs/swagger';
import { CheckoutDayResponseDto } from '@modules/checkout';

/** The days an order may be moved to: the booking horizon without its current day. */
export class RescheduleDayListResponseDto {
  @ApiProperty({
    type: [CheckoutDayResponseDto],
    description:
      'The days in date order, the order’s current day left out; an unavailable day has `reason`.',
  })
  items!: CheckoutDayResponseDto[];
}
