import { ApiProperty } from '@nestjs/swagger';
import { OrderBoardColumnResponseDto } from './order-board-column-response.dto';

/** The orders of one fulfilment day, by status, for the board. */
export class OrderBoardResponseDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-20',
    description: 'The day, Riyadh, `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    type: [OrderBoardColumnResponseDto],
    description:
      'One column per status, in the order an order moves through them; empty columns included.',
  })
  columns!: OrderBoardColumnResponseDto[];
}
