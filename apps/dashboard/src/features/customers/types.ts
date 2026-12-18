// Customers for the admin (ADM-DSH-2, #114), as the generated client types them. Type-only imports: unit tests run
// under plain node.
import type { Schemas } from '../../api/client.ts';

export const CUSTOMER_STATUSES = ['active', 'blocked'] as const satisfies readonly Schemas['AdminCustomerResponseDto']['status'][];
export type CustomerStatus = (typeof CUSTOMER_STATUSES)[number];
export type Customer = Schemas['AdminCustomerResponseDto'];
export type CustomerSummary = Schemas['AdminCustomerSummaryResponseDto'];
export type CustomerPage = Schemas['AdminCustomerPageResponseDto'];
export type CustomerQuery = { status?: CustomerStatus; q?: string; cursor?: string };

/** The average order, in halalas; null with no orders. */
export const averageOrder = (c: Pick<Customer, 'ordersCount' | 'totalSpentHalalas'>) => (c.ordersCount > 0 ? Math.round(c.totalSpentHalalas / c.ordersCount) : null);
