import { ApiProperty } from '@nestjs/swagger';

/** A store's sales and commission over some Riyadh days. Halalas. */
export class EarningsTotalsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 1842000,
    description: 'Sales, net of VAT, minus refunds after delivery.',
  })
  salesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 221040,
    description: 'Jazlah’s commission, net of reversals.',
  })
  commissionHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 1620960,
    description: 'Sales minus commission.',
  })
  netHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 142,
    description: 'Orders delivered or collected in those days.',
  })
  completedOrders!: number;
}
