import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { MaxDayRange } from '@common/decorators/max-day-range.decorator';

/** The cooking page's day strip (`from`–`to`, at most 31 days) and the KPIs of one day. */
export class CookingJobsSummaryQueryDto {
  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-24',
    description: 'The strip’s first Riyadh day, `yyyy-MM-dd`; left out: today.',
  })
  @IsOptional()
  @IsCalendarDate()
  from?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-30',
    description:
      'The strip’s last Riyadh day, included, `yyyy-MM-dd`; left out: today + 6. At most 31 days counting `from` and `to` (VALIDATION_FAILED `maxRange` on `to`).',
  })
  @IsOptional()
  @IsCalendarDate()
  @MaxDayRange('from', 31)
  to?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-24',
    description:
      'The Riyadh day of `kpis` and `noKitchen`, `yyyy-MM-dd`; left out: today.',
  })
  @IsOptional()
  @IsCalendarDate()
  date?: string;
}
