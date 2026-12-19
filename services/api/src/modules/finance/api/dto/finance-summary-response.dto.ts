import { ApiProperty } from '@nestjs/swagger';

/**
 * The admin finance totals of a range of Riyadh days, and of the same number of days
 * just before it (for the trend). Halalas.
 */
export class FinanceSummaryResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 21264000,
    description:
      'The stores’ sales in the range: delivered or collected orders, net of VAT, minus refunds after delivery.',
  })
  salesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 2126400,
    description: 'Jazlah’s commission on those sales, net of reversals.',
  })
  commissionHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 19508000,
    description: 'The sales of the days just before the range, as many days.',
  })
  previousSalesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 1950800,
    description: 'The commission of the days just before the range.',
  })
  previousCommissionHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 16831000,
    description:
      'What Jazlah owes active stores now: the sum of their positive balances.',
  })
  vendorDuesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 842000,
    description:
      'The positive balances of suspended stores now, held back from payouts.',
  })
  onHoldHalalas!: number;
}
