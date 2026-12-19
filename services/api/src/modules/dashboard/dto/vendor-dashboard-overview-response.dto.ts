import { ApiProperty } from '@nestjs/swagger';
import { DASHBOARD_RANGES } from '../dashboard-ranges.constants';
import type { DashboardRange } from '../dashboard-range.type';
import { DashboardAmountKpiResponseDto } from './dashboard-amount-kpi-response.dto';
import { DashboardCountKpiResponseDto } from './dashboard-count-kpi-response.dto';
import { DashboardDayOrdersResponseDto } from './dashboard-day-orders-response.dto';
import { DashboardOnTimeKpiResponseDto } from './dashboard-on-time-kpi-response.dto';
import { DashboardStatusSplitResponseDto } from './dashboard-status-split-response.dto';

/**
 * The dashboard home of a store's own orders (the admin's adds the platform-wide parts).
 * Orders count by the Riyadh day they were placed; an unpaid `pending_payment` order is
 * never counted; orders and sales leave out cancelled and returned orders, and sales are
 * net of succeeded refunds, as `GET /v1/admin/dashboard/kpis` counts them.
 */
export class VendorDashboardOverviewResponseDto {
  @ApiProperty({
    enum: Object.keys(DASHBOARD_RANGES),
    example: '7d',
    description:
      'The window used for `ordersPerDay` (and the admin’s `topVendors`).',
  })
  range!: DashboardRange;

  @ApiProperty({
    type: DashboardCountKpiResponseDto,
    description:
      'Orders placed that count as sales (طلبات اليوم): not cancelled, returned or unpaid, as the KPIs.',
  })
  orders!: DashboardCountKpiResponseDto;

  @ApiProperty({
    type: DashboardAmountKpiResponseDto,
    description:
      'Sales (إيراد اليوم): the totals of those orders net of their succeeded refunds, as the KPIs’ `netSalesHalalas`; never null.',
  })
  revenue!: DashboardAmountKpiResponseDto;

  @ApiProperty({
    type: DashboardAmountKpiResponseDto,
    description:
      'Average order value (متوسط قيمة الطلب): net sales divided by their orders, rounded down, never below zero; null on a day without sales.',
  })
  averageOrderValue!: DashboardAmountKpiResponseDto;

  @ApiProperty({
    type: DashboardOnTimeKpiResponseDto,
    description: 'On-time delivery (التسليم في الوقت).',
  })
  onTimeDelivery!: DashboardOnTimeKpiResponseDto;

  @ApiProperty({
    type: [DashboardDayOrdersResponseDto],
    description:
      'Orders placed on each day of the window, oldest first, today last, zero-filled (7, 14 or 30 entries).',
  })
  ordersPerDay!: DashboardDayOrdersResponseDto[];

  @ApiProperty({
    type: DashboardStatusSplitResponseDto,
    description: 'Today’s orders by status group (حالات الطلبات اليوم).',
  })
  todayByStatus!: DashboardStatusSplitResponseDto;
}
