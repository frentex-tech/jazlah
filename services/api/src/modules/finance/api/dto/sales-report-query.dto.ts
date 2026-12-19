import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { SALES_REPORT_GROUPS } from '../../domain/sales-report-groups.constants';
import { FinanceRangeQueryDto } from './finance-range-query.dto';

/** The sales report: Riyadh days and how to group them. */
export class SalesReportQueryDto extends FinanceRangeQueryDto {
  @ApiProperty({
    enum: SALES_REPORT_GROUPS,
    example: 'day',
    description: 'One row per Riyadh day, or per store.',
  })
  @IsIn(SALES_REPORT_GROUPS)
  groupBy!: (typeof SALES_REPORT_GROUPS)[number];
}
