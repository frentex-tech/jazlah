import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, IsString, Matches } from 'class-validator';
import { MaxDayRange } from '@common/decorators/max-day-range.decorator';

/** A range of Riyadh days (at most 366) for the finance totals and reports. */
export class FinanceRangeQueryDto {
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
      'The last day, included, Riyadh, `yyyy-MM-dd`; at most 366 days counting `from` and `to` (VALIDATION_FAILED `maxRange` on `to`).',
  })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  @MaxDayRange('from', 366)
  to!: string;
}
