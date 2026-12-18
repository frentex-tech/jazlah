import { ApiProperty } from '@nestjs/swagger';
import { ORDER_STATUSES } from '../../domain/order-statuses.constants';
import { OrderSummaryResponseDto } from './order-summary-response.dto';

/** One status column of the orders board. */
export class OrderBoardColumnResponseDto {
  @ApiProperty({
    enum: ORDER_STATUSES,
    example: 'preparing',
    description: 'The status of every order in the column.',
  })
  status!: (typeof ORDER_STATUSES)[number];

  @ApiProperty({
    type: [OrderSummaryResponseDto],
    description: 'The orders, oldest first.',
  })
  orders!: OrderSummaryResponseDto[];
}
