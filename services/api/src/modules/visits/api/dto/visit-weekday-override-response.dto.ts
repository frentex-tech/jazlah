import { ApiProperty } from '@nestjs/swagger';
import { VISIT_WEEKDAYS } from '../../domain/visit-weekdays.constants';
import type { VisitWeekday } from '../../domain/visit-weekday.type';
import { VisitSlotResponseDto } from './visit-slot-response.dto';

/** A vendor's weekday override (§3.6). */
export class VisitWeekdayOverrideResponseDto {
  @ApiProperty({
    enum: VISIT_WEEKDAYS,
    example: 'fri',
    description: 'The weekday.',
  })
  weekday!: VisitWeekday;

  @ApiProperty({
    example: true,
    description: 'True: no visits on that weekday.',
  })
  closed!: boolean;

  @ApiProperty({
    type: [VisitSlotResponseDto],
    description:
      'The weekday’s slots instead of the default; empty when closed.',
  })
  slots!: VisitSlotResponseDto[];
}
