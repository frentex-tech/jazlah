import { ApiProperty } from '@nestjs/swagger';

/** The on-time delivery share today and yesterday (Riyadh days). */
export class DashboardOnTimeKpiResponseDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    example: 94,
    description:
      'Of the orders handed over today (moved to `delivered` or `collected`), the percent handed over on or before their fulfilment day, one decimal; null when none was handed over.',
  })
  todayPercent!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 92,
    description: 'The same for yesterday; null when none was handed over.',
  })
  yesterdayPercent!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 2,
    description:
      'Today minus yesterday, in percentage points; null when either is null.',
  })
  changePoints!: number | null;
}
