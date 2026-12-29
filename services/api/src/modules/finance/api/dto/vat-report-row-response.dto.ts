import { ApiProperty } from '@nestjs/swagger';

/** The output VAT of one Riyadh day. Halalas. */
export class VatReportRowResponseDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-11',
    description:
      'The Riyadh day the orders were delivered or collected and the visit earnings earned.',
  })
  date!: string;

  @ApiProperty({
    type: 'integer',
    example: 42,
    description: 'Orders delivered or collected that day.',
  })
  orders!: number;

  @ApiProperty({
    type: 'integer',
    example: 3,
    description:
      'Visit fees, lapsed visit-fee credits and forfeited animal deposits earned that day (#1055, visits.md §4.4), every vendor’s.',
  })
  visitEarnings!: number;

  @ApiProperty({
    type: 'integer',
    example: 57500,
    description:
      'Their amounts, VAT included: the part of `totalHalalas` that is visits, not orders.',
  })
  visitTotalHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 7500,
    description:
      'Their VAT, each round-half-up(amount × 15 / 115): the part of `vatHalalas` that is visits.',
  })
  visitVatHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 4715000,
    description: 'The orders’ totals, VAT included, plus `visitTotalHalalas`.',
  })
  totalHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 615000,
    description:
      'The orders’ output VAT (each order’s VAT as charged) plus `visitVatHalalas`.',
  })
  vatHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 23000,
    description:
      'The day’s refunds made (pending or done, not failed) of orders delivered or collected, VAT included (QA M-8).',
  })
  refundedHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 3000,
    description:
      'The VAT those refunds give back: each refund round-half-up(amount × 15 / 115).',
  })
  refundedVatHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 612000,
    description:
      'Output VAT less the refunds’ VAT (`vatHalalas − refundedVatHalalas`); below 0 on a day of refunds only.',
  })
  netVatHalalas!: number;
}
