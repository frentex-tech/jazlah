import { Injectable } from '@nestjs/common';
import { GetOrderOverviewUseCase, type OrderOverview } from '@modules/orders';
import { VendorDirectory } from '@modules/vendors';
import type { DashboardRange } from './dashboard-range.type';
import { DASHBOARD_RANGES } from './dashboard-ranges.constants';
import type { AdminDashboardOverviewResponseDto } from './dto/admin-dashboard-overview-response.dto';
import type { VendorDashboardOverviewResponseDto } from './dto/vendor-dashboard-overview-response.dto';

/**
 * The dashboard home (issue #365). Owns no table: it puts together what other modules
 * export, the orders' overview (orders module) and the stores' names (vendors module);
 * complaints and payouts join `attention` when their modules exist.
 */
@Injectable()
export class DashboardService {
  constructor(
    private readonly orderOverview: GetOrderOverviewUseCase,
    private readonly vendors: VendorDirectory,
  ) {}

  /** Every store's orders, the five best sellers and the attention counts. */
  async adminOverview(
    range: DashboardRange,
  ): Promise<AdminDashboardOverviewResponseDto> {
    const overview = await this.orderOverview.execute(
      {},
      DASHBOARD_RANGES[range],
    );
    const names = await this.vendors.namesOf(
      overview.topVendors.map((vendor) => vendor.vendorId),
    );
    return {
      ...toOverviewResponse(overview, range),
      topVendors: overview.topVendors.map((vendor) => ({
        ...vendor,
        // A store with orders cannot be deleted (orders restrict it).
        name: names.get(vendor.vendorId) ?? { ar: '', en: '' },
      })),
      attention: {
        openComplaints: null,
        lateShipments: overview.lateOrders,
        payoutsAwaitingApproval: null,
      },
    };
  }

  /** One store's own orders. */
  async vendorOverview(
    vendorId: string,
    range: DashboardRange,
  ): Promise<VendorDashboardOverviewResponseDto> {
    const overview = await this.orderOverview.execute(
      { vendorId },
      DASHBOARD_RANGES[range],
    );
    return toOverviewResponse(overview, range);
  }
}

function toOverviewResponse(
  overview: OrderOverview,
  range: DashboardRange,
): VendorDashboardOverviewResponseDto {
  const { orders, revenue, averageOrderValue, onTimeDeliveryPercent } =
    overview;
  return {
    range,
    orders: {
      today: orders.today,
      yesterday: orders.yesterday,
      changePercent: orders.change,
    },
    revenue: {
      todayHalalas: revenue.today.halalas,
      yesterdayHalalas: revenue.yesterday.halalas,
      changePercent: revenue.change,
    },
    averageOrderValue: {
      todayHalalas: averageOrderValue.today?.halalas ?? null,
      yesterdayHalalas: averageOrderValue.yesterday?.halalas ?? null,
      changePercent: averageOrderValue.change,
    },
    onTimeDelivery: {
      todayPercent: onTimeDeliveryPercent.today,
      yesterdayPercent: onTimeDeliveryPercent.yesterday,
      changePoints: onTimeDeliveryPercent.change,
    },
    ordersPerDay: overview.ordersPerDay.map((day) => ({ ...day })),
    todayByStatus: { ...overview.todayByStatus },
  };
}
