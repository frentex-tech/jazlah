import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import type { DashboardRange } from '../dashboard-range.type';
import { DASHBOARD_RANGES } from '../dashboard-ranges.constants';

/** The window of a dashboard overview. */
export class DashboardOverviewQueryDto {
  @ApiPropertyOptional({
    enum: Object.keys(DASHBOARD_RANGES),
    default: '7d',
    example: '7d',
    description:
      'The window of `ordersPerDay` and `topVendors`: the last 7, 14 or 30 Riyadh days, today included. Default `7d`. The today/yesterday figures do not depend on it.',
  })
  @IsOptional()
  @IsIn(Object.keys(DASHBOARD_RANGES))
  range?: DashboardRange;
}
