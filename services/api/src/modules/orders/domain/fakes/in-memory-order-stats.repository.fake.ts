import type { CountedOrderSales } from '../counted-order-sales.type';
import type { HandedOverDayVat } from '../handed-over-day-vat.type';
import type { OrderReference } from '../order-reference.type';
import type { CustomerOrderTotals } from '../customer-order-totals.type';
import type { OrderDayStatusCount } from '../order-day-status-count.type';
import type { OrderDeliveryDayCount } from '../order-delivery-day-count.type';
import type { OrderOverviewScope } from '../order-overview-scope.type';
import type { OrderStatsRepository } from '../ports/order-stats.repository.port';
import type { ProductSales } from '../product-sales.type';
import type { VendorSales } from '../vendor-sales.type';

/**
 * `OrderStatsRepository` for unit tests: answers the aggregates a test sets (the summing
 * itself is SQL, proven by test/dashboard.e2e-spec.ts) and records what it was asked.
 */
export class InMemoryOrderStatsRepository implements OrderStatsRepository {
  byDayAndStatus: OrderDayStatusCount[] = [];
  deliveries: OrderDeliveryDayCount[] = [];
  vendors: VendorSales[] = [];
  late = 0;
  sales: CountedOrderSales = {
    orders: 0,
    totalHalalas: 0,
    codOrders: 0,
    codTotalHalalas: 0,
    orderIds: [],
  };
  /** The sales of a range starting at this instant (ISO), instead of `sales`. */
  salesFrom = new Map<string, CountedOrderSales>();
  products: ProductSales[] = [];
  customers: CustomerOrderTotals[] = [];
  references: OrderReference[] = [];
  vatDays: HandedOverDayVat[] = [];
  handedOver: string[] = [];
  /** The occasion orders `occasionOrdersNumbered` searches, newest first. */
  occasionOrders: { id: string; number: string }[] = [];
  readonly askedReferences: (readonly string[])[] = [];
  readonly askedCustomers: (readonly string[])[] = [];
  readonly askedRanges: { from: Date; to: Date; limit?: number }[] = [];
  readonly asked: { scope: OrderOverviewScope; from?: Date; today?: string }[] =
    [];

  readonly waitingByVendor = new Map<
    string,
    { count: number; firstDate: string | null }
  >();
  waitingOrders(vendorId: string) {
    return Promise.resolve(
      this.waitingByVendor.get(vendorId) ?? { count: 0, firstDate: null },
    );
  }
  countByDayAndStatus(
    scope: OrderOverviewScope,
    from: Date,
  ): Promise<OrderDayStatusCount[]> {
    this.asked.push({ scope, from });
    return Promise.resolve(this.byDayAndStatus);
  }

  countDeliveriesByDay(
    scope: OrderOverviewScope,
    from: Date,
  ): Promise<OrderDeliveryDayCount[]> {
    this.asked.push({ scope, from });
    return Promise.resolve(this.deliveries);
  }

  topVendors(
    scope: OrderOverviewScope,
    from: Date,
    limit: number,
  ): Promise<VendorSales[]> {
    this.asked.push({ scope, from });
    return Promise.resolve(this.vendors.slice(0, limit));
  }

  countLate(scope: OrderOverviewScope, today: string): Promise<number> {
    this.asked.push({ scope, today });
    return Promise.resolve(this.late);
  }

  sumSales(
    from: Date,
    to: Date,
    scope: OrderOverviewScope = {},
  ): Promise<CountedOrderSales> {
    this.askedRanges.push({ from, to });
    this.asked.push({ scope, from });
    return Promise.resolve(
      this.salesFrom.get(from.toISOString()) ?? this.sales,
    );
  }

  topProducts(from: Date, to: Date, limit: number): Promise<ProductSales[]> {
    this.askedRanges.push({ from, to, limit });
    return Promise.resolve(this.products.slice(0, limit));
  }

  totalsByCustomer(userIds: readonly string[]): Promise<CustomerOrderTotals[]> {
    this.askedCustomers.push(userIds);
    return Promise.resolve(
      this.customers.filter((row) => userIds.includes(row.userId)),
    );
  }

  referencesOf(orderIds: readonly string[]): Promise<OrderReference[]> {
    this.askedReferences.push(orderIds);
    return Promise.resolve(
      this.references.filter((row) => orderIds.includes(row.id)),
    );
  }

  occasionOrdersNumbered(text: string, limit: number): Promise<string[]> {
    const suffix = text.toLowerCase();
    return Promise.resolve(
      this.occasionOrders
        .filter((order) => order.number.toLowerCase().endsWith(suffix))
        .slice(0, limit)
        .map((order) => order.id),
    );
  }

  handedOverAmong(orderIds: readonly string[]): Promise<string[]> {
    return Promise.resolve(
      this.handedOver.filter((id) => orderIds.includes(id)),
    );
  }

  vatByDay(from: Date, to: Date): Promise<HandedOverDayVat[]> {
    this.askedRanges.push({ from, to });
    return Promise.resolve(this.vatDays);
  }
}
