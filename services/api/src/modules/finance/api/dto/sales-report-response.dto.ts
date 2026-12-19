import { ApiProperty } from '@nestjs/swagger';
import { SalesReportRowResponseDto } from './sales-report-row-response.dto';

/** The sales report of a range of Riyadh days. */
export class SalesReportResponseDto {
  @ApiProperty({
    type: [SalesReportRowResponseDto],
    description:
      'The rows: every day of the range in order, or every store with sales, most first.',
  })
  rows!: SalesReportRowResponseDto[];

  @ApiProperty({
    type: SalesReportRowResponseDto,
    description: 'The whole range (`key` `total`, no store).',
  })
  total!: SalesReportRowResponseDto;
}
