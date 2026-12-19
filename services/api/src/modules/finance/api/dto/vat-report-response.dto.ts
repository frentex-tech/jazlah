import { ApiProperty } from '@nestjs/swagger';
import { VatReportRowResponseDto } from './vat-report-row-response.dto';

/** Output VAT over a range of Riyadh days: per day, and the total (the sum of the orders' VAT). */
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
    example: 4715000,
    description: 'Their totals, VAT included.',
  })
  totalHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 615000,
    description: 'Their VAT.',
  })
  vatHalalas!: number;
}
