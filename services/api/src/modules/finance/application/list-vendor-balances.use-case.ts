import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { BalanceFilter } from '../domain/balance-filter.type';
import {
  FINANCE_VENDORS,
  type FinanceVendors,
} from '../domain/ports/finance-vendors.port';
import {
  VENDOR_LEDGER,
  type VendorLedgerRepository,
} from '../domain/ports/vendor-ledger.repository.port';
import type { VendorBalanceStatus } from '../domain/vendor-balance-status.type';
import type { VendorBalanceView } from './vendor-balance-view.type';

/**
 * One page of the stores' accounts, newest first, with their names and status:
 * `on_hold` a suspended store, `ready` a positive balance of an active one,
 * `nothing_due` zero or less; optionally only one status.
 */
@Injectable()
export class ListVendorBalancesUseCase {
  constructor(
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
  ) {}

  async execute(
    status: VendorBalanceStatus | null,
    page: PageRequest,
  ): Promise<Page<VendorBalanceView>> {
    const suspended = await this.vendors.suspendedIds();
    const found = await this.ledger.balances(filterOf(status, suspended), page);
    const vendors = await this.vendors.byIds(
      found.items.map((item) => item.vendorId),
    );
    return {
      nextCursor: found.nextCursor,
      items: found.items.map((item) => ({
        ...item,
        vendorName: vendors.get(item.vendorId)?.name ?? { ar: '', en: '' },
        status: suspended.includes(item.vendorId)
          ? 'on_hold'
          : item.balance.halalas > 0
            ? 'ready'
            : 'nothing_due',
      })),
    };
  }
}

function filterOf(
  status: VendorBalanceStatus | null,
  suspended: readonly string[],
): BalanceFilter {
  if (status === null) return { kind: 'all' };
  if (status === 'on_hold') return { kind: 'only', vendorIds: suspended };
  return { kind: 'except', vendorIds: suspended, positive: status === 'ready' };
}
