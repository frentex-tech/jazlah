import { ApiProperty } from '@nestjs/swagger';
import { OCCASION_DAY_STATUSES } from '../../domain/occasion-day-statuses.constants';
import type { OccasionDayStatus } from '../../domain/occasion-day-status.type';

/** A day of «تاريخ المناسبة». */
export class OccasionDayResponseDto {
  @ApiProperty({
    example: '2027-01-11',
    description: 'The Riyadh day, `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    enum: OCCASION_DAY_STATUSES,
    enumName: 'OccasionDayStatus',
    example: 'available',
    description:
      '`available`, `full` (no carcasses left: «مكتمل») or `closed` («مغلق»).',
  })
  status!: OccasionDayStatus;

  @ApiProperty({
    type: 'integer',
    example: 14,
    description:
      'How many carcasses that day can still take; 0 when full or closed.',
  })
  remaining!: number;
}
