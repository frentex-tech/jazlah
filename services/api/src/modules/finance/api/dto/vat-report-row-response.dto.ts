import { ApiProperty } from '@nestjs/swagger';

/** The output VAT of one Riyadh day. Halalas. */
export class VatReportRowResponseDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-11',
    description: 'The Riyadh day the orders were delivered or collected.',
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
    example: 4715000,
    description: 'Their totals, VAT included.',
  })
  totalHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 615000,
    description: 'Their output VAT (each order’s VAT as charged).',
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
