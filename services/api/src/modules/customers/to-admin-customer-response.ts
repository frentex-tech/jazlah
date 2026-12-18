import type { CustomerOrderSummary } from '@modules/orders';
import type { CustomerAccount } from '@modules/users';
import type { AdminCustomerSummaryResponseDto } from './dto/admin-customer-summary-response.dto';

/** A customer in the admin list: their account, saved name and orders. */
export function toAdminCustomerSummary(
  account: CustomerAccount,
  fullName: string | null,
  orders: CustomerOrderSummary,
): AdminCustomerSummaryResponseDto {
  return {
    id: account.id,
    name: fullName,
    phone: account.phone,
    status: account.disabledAt === null ? 'active' : 'blocked',
    ordersCount: orders.ordersCount,
    totalSpentHalalas: orders.spentHalalas,
    lastOrderAt: orders.lastOrderAt,
    createdAt: account.createdAt,
  };
}
