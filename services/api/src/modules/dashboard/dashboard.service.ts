import { CountStoreProductsUseCase } from '@modules/catalog';
import type { DashboardOverviewResponseDto } from './dto/dashboard-overview-response.dto';
import { Injectable } from '@nestjs/common';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { ComplaintCountsService } from '@modules/complaints';
import { CountCookingJobsWithoutKitchenUseCase } from '@modules/cooking';
import { CountPayoutsAwaitingApprovalUseCase } from '@modules/finance';
import {
  CountWaitingOrdersUseCase,
  GetOrderKpisUseCase,
  GetOrderOverviewUseCase,
  netSalesOf,
  type OrderOverview,
} from '@modules/orders';
import { UsersService } from '@modules/users';
import { VendorDirectory } from '@modules/vendors';
import type { DashboardRange } from './dashboard-range.type';
import { DASHBOARD_RANGES } from './dashboard-ranges.constants';
import type { AdminDashboardKpisResponseDto } from './dto/admin-dashboard-kpis-response.dto';
import type { AdminDashboardOverviewResponseDto } from './dto/admin-dashboard-overview-response.dto';
import type { VendorDashboardOverviewResponseDto } from './dto/vendor-dashboard-overview-response.dto';

/**
 * The dashboard home (issue #365). Owns no table: it puts together what other modules
 * export, the orders' overview (orders module), the stores' names (vendors module) and,
 * in the admin's `attention`, the open complaints (complaints module) and the payouts
 * awaiting approval (finance module) and the cooking jobs without a kitchen (cooking module).
 */
@Injectable()
export class DashboardService {
  constructor(
    private readonly orderOverview: GetOrderOverviewUseCase,
    private readonly vendors: VendorDirectory,
    private readonly orderKpis: GetOrderKpisUseCase,
    private readonly users: UsersService,
    private readonly complaints: ComplaintCountsService,
    private readonly payouts: CountPayoutsAwaitingApprovalUseCase,
    private readonly cookingJobs: CountCookingJobsWithoutKitchenUseCase,
    private readonly waiting: CountWaitingOrdersUseCase,
    private readonly catalog: CountStoreProductsUseCase,
  ) {}

  /**
   * Every store's KPIs over Riyadh days `from` to `to`, both included (ADM-API-2): the
   * orders placed in the range that count as sales, net of what was refunded of them,
   * new customers, cash-on-delivery orders and the top products. Product sales are their
   * line totals; refunds are per order and name no items, so they are not spread over
   * products.
   */
  async adminKpis(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<AdminDashboardKpisResponseDto> {
    const start = RiyadhCalendar.startOf(from);
    const end = RiyadhCalendar.startOf(RiyadhCalendar.addDays(to, 1));
    const [{ sales, topProducts }, newCustomers] = await Promise.all([
      this.orderKpis.execute(from, to),
      this.users.countCustomersCreated(start, end),
    ]);
    const refundsHalalas = sales.refundedHalalas;
    const { net, average } = netSalesOf(sales);
    return {
      from,
      to,
      ordersCount: sales.orders,
      grossSalesHalalas: sales.totalHalalas,
      refundsHalalas,
      netSalesHalalas: net.halalas,
      averageOrderValueHalalas: average?.halalas ?? 0,
      newCustomers,
      codOrdersCount: sales.codOrders,
      codSalesHalalas: sales.codTotalHalalas,
      topProducts: topProducts.map((product) => ({
        productId: product.productId,
        name: product.name,
        quantity: product.quantity,
        netSalesHalalas: product.salesHalalas,
      })),
    };
  }

  /** Every store's orders, the five best sellers and the attention counts. */
  async adminOverview(
    range: DashboardRange,
  ): Promise<AdminDashboardOverviewResponseDto> {
    const [
      overview,
      openComplaints,
      payoutsAwaitingApproval,
      cookingJobsWithoutKitchen,
    ] = await Promise.all([
      this.orderOverview.execute({}, DASHBOARD_RANGES[range]),
      this.complaints.countOpen(),
      this.payouts.execute(),
      this.cookingJobs.execute(),
    ]);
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
        openComplaints,
        lateShipments: overview.lateOrders,
        payoutsAwaitingApproval,
        cookingJobsWithoutKitchen,
      },
    };
  }

  /** One store's own orders. */
  async vendorOverview(
    vendorId: string,
    range: DashboardRange,
  ): Promise<VendorDashboardOverviewResponseDto> {
    const [overview, waitingOrders, products] = await Promise.all([
      this.orderOverview.execute({ vendorId }, DASHBOARD_RANGES[range]),
      this.waiting.execute(vendorId),
      this.catalog.execute(vendorId),
    ]);
    return { ...toOverviewResponse(overview, range), waitingOrders, products };
  }
}

function toOverviewResponse(
  overview: OrderOverview,
  range: DashboardRange,
): DashboardOverviewResponseDto {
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
