import type { OrderStatus } from './order-status.type';

/** Which orders the admin exports: placed on Riyadh days `from` to `to` (`yyyy-MM-dd`), both included. */
export type OrderExportFilter = Readonly<{
  from: string;
  to: string;
  status?: OrderStatus | undefined;
  vendorId?: string | undefined;
}>;
