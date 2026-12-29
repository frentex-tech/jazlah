import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional } from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { MaxDayRange } from '@common/decorators/max-day-range.decorator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import type { VisitBookingStatus } from '../../domain/visit-booking-status.type';

const VENDOR_STATUSES = [
  'booked',
  'checked_in',
  'completed',
  'cancelled',
  'no_show',
] as const;

/** The vendor's bookings (visits.md §5.3): days and statuses. */
export class ListVendorVisitBookingsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    example: '2027-01-01',
    description: 'Visit days from this one (Riyadh, included).',
  })
  @IsOptional()
  @IsCalendarDate()
  from?: string;

  @ApiPropertyOptional({
    example: '2027-01-31',
    description:
      'Visit days up to this one (Riyadh, included); `to − from` up to 31.',
  })
  @IsOptional()
  @IsCalendarDate()
  @MaxDayRange('from', 32)
  to?: string;

  @ApiPropertyOptional({
    type: String,
    example: 'booked,checked_in',
    description: `One or more of ${VENDOR_STATUSES.join(', ')}, comma separated.`,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.split(',') : value,
  )
  @IsIn(VENDOR_STATUSES, { each: true })
  status?: VisitBookingStatus[];
}
