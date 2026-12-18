import type { OrderSalesTotals } from './order-sales-totals.type';
import type { ProductSales } from './product-sales.type';

/** The orders' side of the dashboard KPIs over a range of Riyadh days (ADM-API-2). */
export type OrderKpis = Readonly<{
  sales: OrderSalesTotals;
  topProducts: readonly ProductSales[];
}>;
