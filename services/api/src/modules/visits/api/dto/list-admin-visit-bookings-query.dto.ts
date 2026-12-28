import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { MaxDayRange } from '@common/decorators/max-day-range.decorator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { VISIT_BOOKING_STATUSES } from '../../domain/visit-booking-statuses.constants';
import type { VisitBookingStatus } from '../../domain/visit-booking-status.type';

/** Every visit booking (visits.md §5.4): a vendor, statuses and days. */
export class ListAdminVisitBookingsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060',
    description: 'Only this vendor’s bookings.',
  })
  @IsOptional()
  @IsUUID()
  vendorId?: string;

  @ApiPropertyOptional({
    type: String,
    example: 'pending_payment,booked',
    description: `One or more of ${VISIT_BOOKING_STATUSES.join(', ')}, comma separated.`,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.split(',') : value,
  )
  @IsIn(VISIT_BOOKING_STATUSES, { each: true })
  status?: VisitBookingStatus[];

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
}
