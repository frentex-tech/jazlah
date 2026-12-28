import { ApiProperty } from '@nestjs/swagger';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { MaxDayRange } from '@common/decorators/max-day-range.decorator';

/** The days of the vendor calendar (§5.3): at most 31, the past allowed. */
export class VendorVisitCalendarQueryDto {
  @ApiProperty({
    example: '2027-01-07',
    description: 'The first Riyadh day, `yyyy-MM-dd`.',
  })
  @IsCalendarDate()
  from!: string;

  @ApiProperty({
    example: '2027-01-13',
    description:
      'The last Riyadh day, `from` or later, at most 31 days with both included.',
  })
  @IsCalendarDate()
  @MaxDayRange('from', 31)
  to!: string;
}
