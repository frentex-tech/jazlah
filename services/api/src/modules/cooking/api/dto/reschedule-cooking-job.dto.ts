import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';

/** The new Riyadh day (and, for an Adha order, slot) of a cooking job and its order (contract kitchens.md §5.7). */
export class RescheduleCookingJobDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-26',
    description:
      'The new Riyadh fulfilment day, `yyyy-MM-dd`: open for the order’s cooked delivery (cutoff, closed days, the day capacity) and, before the meat is sent, with a kitchen that can take the job.',
  })
  @IsCalendarDate()
  date!: string;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description:
      'An Eid al-Adha order’s new slot, one of `date`’s: required for it (ADHA_SLOT_REQUIRED `missing`, `notOnDate`), refused for any other order (`notAdhaCart`). Its own slot again is RESCHEDULE_SAME_DAY; its own day in another slot is allowed.',
    example: 'a1b2c3d4-0000-4000-8000-000000000002',
  })
  @IsOptional()
  @IsUUID()
  slotId?: string;
}
