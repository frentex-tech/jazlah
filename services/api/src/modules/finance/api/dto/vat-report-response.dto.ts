import { ApiProperty } from '@nestjs/swagger';
import { VatReportRowResponseDto } from './vat-report-row-response.dto';

/** Output VAT over a range of Riyadh days: per day, and the total (the sum of the orders' and the visit earnings' VAT). */
export class VatReportResponseDto {
  @ApiProperty({
    type: [VatReportRowResponseDto],
    description: 'Every day of the range, in order.',
  })
  rows!: VatReportRowResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 42,
    description: 'Orders in the range.',
  })
  orders!: number;

  @ApiProperty({
    type: 'integer',
    example: 3,
    description:
      'Visit fees, lapsed visit-fee credits and forfeited animal deposits earned in the range (#1055, visits.md §4.4), every vendor’s.',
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
    description: 'The orders’ VAT plus `visitVatHalalas`.',
  })
  vatHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 23000,
    description:
      'The range’s refunds made (pending or done, not failed) of orders delivered or collected, VAT included (QA M-8).',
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
