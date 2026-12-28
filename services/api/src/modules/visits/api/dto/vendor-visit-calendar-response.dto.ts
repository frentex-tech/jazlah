import { ApiProperty } from '@nestjs/swagger';
import { VisitCalendarDayResponseDto } from './visit-calendar-day-response.dto';

/** The vendor calendar (§5.3). */
export class VendorVisitCalendarResponseDto {
  @ApiProperty({
    type: [VisitCalendarDayResponseDto],
    description: 'Every day from `from` to `to`.',
  })
  days!: VisitCalendarDayResponseDto[];
}
