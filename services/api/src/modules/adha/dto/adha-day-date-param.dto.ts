import { ApiProperty } from '@nestjs/swagger';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';

/** A season day in the path. */
export class AdhaDayDateParamDto {
  @ApiProperty({
    example: '2027-05-16',
    description:
      'The day, Riyadh `yyyy-MM-dd`; not a real day: VALIDATION_FAILED `isCalendarDate`; not a season day: NOT_FOUND.',
  })
  @IsCalendarDate()
  date!: string;
}
