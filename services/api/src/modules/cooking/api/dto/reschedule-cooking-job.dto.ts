import { ApiProperty } from '@nestjs/swagger';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';

/** The new Riyadh day of a cooking job and its order (contract kitchens.md §5.7). */
export class RescheduleCookingJobDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-26',
    description:
      'The new Riyadh fulfilment day, `yyyy-MM-dd`: open for the order’s cooked delivery (cutoff, closed days, the day capacity) and, before the meat is sent, with a kitchen that can take the job.',
  })
  @IsCalendarDate()
  date!: string;
}
