import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsString, Matches } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';

/** One page of ledger entries, newest first, optionally within Riyadh days. */
export class FinanceEntriesQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-01',
    description: 'Only entries from this Riyadh day, `yyyy-MM-dd`.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  from?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-31',
    description: 'Only entries up to this Riyadh day, included, `yyyy-MM-dd`.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  to?: string;
}
