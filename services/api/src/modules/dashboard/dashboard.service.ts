import { Inject, Injectable } from '@nestjs/common';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { Money } from '@common/money/money';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import {
  GetOrderKpisUseCase,
  GetOrderOverviewUseCase,
  type OrderOverview,
} from '@modules/orders';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import { UsersService } from '@modules/users';
import { VendorDirectory } from '@modules/vendors';
import type { DashboardRange } from './dashboard-range.type';
import { DASHBOARD_RANGES } from './dashboard-ranges.constants';
import type { AdminDashboardKpisResponseDto } from './dto/admin-dashboard-kpis-response.dto';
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
    private readonly orderKpis: GetOrderKpisUseCase,
    private readonly users: UsersService,
    @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepository,
  ) {}

  /**
   * Every store's KPIs over Riyadh days `from` to `to`, both included (ADM-API-2): sales
   * net of the refunds completed in the range, new customers, cash-on-delivery orders and
   * the top products. Product sales are their line totals; refunds are per order and
   * name no items, so they are not spread over products.
   */
  async adminKpis(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<AdminDashboardKpisResponseDto> {
    const start = RiyadhCalendar.startOf(from);
    const end = RiyadhCalendar.startOf(RiyadhCalendar.addDays(to, 1));
    const [{ sales, topProducts }, newCustomers, refundsHalalas] =
      await Promise.all([
        this.orderKpis.execute(from, to),
        this.users.countCustomersCreated(start, end),
        this.payments.sumCompletedRefunds(start, end),
      ]);
    const net = Money.of(sales.totalHalalas).subtract(Money.of(refundsHalalas));
    // Refunds of orders placed before the range can outweigh its sales; no negative average.
    const average =
      sales.orders === 0 || net.halalas < 0
        ? Money.zero()
        : net.multiplyByFractionDown(1, sales.orders);
    return {
      from,
      to,
      ordersCount: sales.orders,
      grossSalesHalalas: sales.totalHalalas,
      refundsHalalas,
      netSalesHalalas: net.halalas,
      averageOrderValueHalalas: average.halalas,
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
