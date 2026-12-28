import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';

/** The days asked for (§5.1): at most 31 at once, or VALIDATION_FAILED on `to`. */
export class PublicVisitSlotsQueryDto {
  @ApiPropertyOptional({
    example: '2027-01-07',
    description: 'The first Riyadh day, `yyyy-MM-dd`; left out, today.',
  })
  @IsOptional()
  @IsCalendarDate()
  from?: string;

  @ApiPropertyOptional({
    example: '2027-01-20',
    description:
      'The last Riyadh day, `from` or later, at most 31 days with both included (`minRange`, `maxRange`); left out, `from` + 13.',
  })
  @IsOptional()
  @IsCalendarDate()
  to?: string;
}
