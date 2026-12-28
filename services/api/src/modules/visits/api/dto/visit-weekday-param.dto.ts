import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { VISIT_WEEKDAYS } from '../../domain/visit-weekdays.constants';
import type { VisitWeekday } from '../../domain/visit-weekday.type';

/** The `:weekday` path parameter: `sun` to `sat`, or VALIDATION_FAILED on `weekday`. */
export class VisitWeekdayParamDto {
  @ApiProperty({
    enum: VISIT_WEEKDAYS,
    example: 'fri',
    description: 'The weekday.',
  })
  @IsIn(VISIT_WEEKDAYS)
  weekday!: VisitWeekday;
}
