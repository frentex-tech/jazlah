import { ApiProperty } from '@nestjs/swagger';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';

/** The `:date` path parameter: a Riyadh day, or VALIDATION_FAILED on `date`. */
export class VisitDateParamDto {
  @ApiProperty({
    example: '2027-01-14',
    description: 'The Riyadh day, `yyyy-MM-dd`.',
  })
  @IsCalendarDate()
  date!: string;
}
