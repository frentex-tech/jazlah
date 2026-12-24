import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { MaxDayRange } from '@common/decorators/max-day-range.decorator';

/** The Riyadh days of the kitchen board, at most 7. */
export class ListKitchenJobsQueryDto {
  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-24',
    description: 'The first Riyadh day, `yyyy-MM-dd`; left out: today.',
  })
  @IsOptional()
  @IsCalendarDate()
  from?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-24',
    description:
      'The last Riyadh day, included, `yyyy-MM-dd`; left out: today. At most 7 days counting `from` and `to` (VALIDATION_FAILED `maxRange` on `to`).',
  })
  @IsOptional()
  @IsCalendarDate()
  @MaxDayRange('from', 7)
  to?: string;
}
