import { ApiProperty } from '@nestjs/swagger';

/**
 * Today's orders by status group; the four add up to `orders.today`. The statuses of
 * each group are listed in docs/frontend/dashboard.md.
 */
export class DashboardStatusSplitResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 79,
    description: 'Delivered or collected.',
  })
  delivered!: number;

  @ApiProperty({
    type: 'integer',
    example: 28,
    description: 'New, confirmed, preparing or ready.',
  })
  preparing!: number;

  @ApiProperty({
    type: 'integer',
    example: 15,
    description: 'Picked up, out for delivery, or a failed delivery attempt.',
  })
  onTheWay!: number;

  @ApiProperty({
    type: 'integer',
    example: 6,
    description: 'Cancelled or returned.',
  })
  cancelled!: number;
}
