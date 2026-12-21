import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsISO8601,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';
import { CSV_LANGUAGES } from '@common/text/csv-languages.constants';
import type { CsvLanguage } from '@common/text/csv-language.type';
import { MaxDayRange } from '@common/decorators/max-day-range.decorator';
import { ORDER_STATUSES } from '../../domain/order-statuses.constants';

/** Which orders to export: placed in a range of Riyadh days (at most 31), filtered. */
export class ExportOrdersQueryDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-01',
    description: 'The first day, Riyadh, `yyyy-MM-dd`.',
  })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  from!: string;

  @ApiProperty({
    format: 'date',
    example: '2026-12-31',
    description:
      'The last day, included, Riyadh, `yyyy-MM-dd`; `from` or later (`minRange`) and the range at most 31 days, both included (`maxRange`: 1 to 31 December passes, 1 December to 1 January fails), both VALIDATION_FAILED on `to`.',
  })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  @MaxDayRange('from', 31)
  to!: string;

  @ApiPropertyOptional({
    enum: ORDER_STATUSES,
    example: 'delivered',
    description: 'Only orders in this status.',
  })
  @IsOptional()
  @IsIn(ORDER_STATUSES)
  status?: (typeof ORDER_STATUSES)[number];

  @ApiPropertyOptional({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'Only this vendor’s orders (UUID).',
  })
  @IsOptional()
  @IsUUID()
  vendorId?: string;

  @ApiPropertyOptional({
    enum: CSV_LANGUAGES,
    default: 'ar',
    example: 'en',
    description:
      'The language of the headers, statuses, methods and store names (QA U-16); `ar` when absent. Amounts are SAR with 2 decimals, times Riyadh.',
  })
  @IsOptional()
  @IsIn(CSV_LANGUAGES)
  lang?: CsvLanguage;
}
