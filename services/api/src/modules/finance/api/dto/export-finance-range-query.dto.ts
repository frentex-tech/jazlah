import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, IsString, Matches } from 'class-validator';
import { MaxDayRange } from '@common/decorators/max-day-range.decorator';

/** A range of Riyadh days (at most 31, as the orders export) for a finance CSV export. */
export class ExportFinanceRangeQueryDto {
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
      'The last day, included, Riyadh, `yyyy-MM-dd`; `from` or later (`minRange`) and at most 31 days after it (`maxRange`), both VALIDATION_FAILED on `to`.',
  })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  @MaxDayRange('from', 31)
  to!: string;
}
