import type { OrderSale } from '../order-sale.type';
import type { OrderSales } from '../ports/order-sales.port';

/** OrderSales in memory (unit tests only): the orders in `sales`, by id. */
export class InMemoryOrderSales implements OrderSales {
  readonly sales = new Map<string, OrderSale>();

  saleOf(orderId: string): Promise<OrderSale | null> {
    return Promise.resolve(this.sales.get(orderId) ?? null);
  }
}
