import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { SALES_REPORT_GROUPS } from '../../domain/sales-report-groups.constants';
import { ExportFinanceRangeQueryDto } from './export-finance-range-query.dto';

/** The sales report to export: Riyadh days (at most 31) and how to group them. */
export class ExportSalesReportQueryDto extends ExportFinanceRangeQueryDto {
  @ApiProperty({
    enum: SALES_REPORT_GROUPS,
    example: 'day',
    description: 'One row per Riyadh day, or per store.',
  })
  @IsIn(SALES_REPORT_GROUPS)
  groupBy!: (typeof SALES_REPORT_GROUPS)[number];
}
