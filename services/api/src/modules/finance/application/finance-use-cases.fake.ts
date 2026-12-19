import { AsyncLocalStorage } from 'node:async_hooks';
import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import { InMemoryFinanceFeed } from '../domain/fakes/in-memory-finance-feed.fake';
import { InMemoryFinanceSettings } from '../domain/fakes/in-memory-finance-settings.fake';
import { InMemoryFinanceVendors } from '../domain/fakes/in-memory-finance-vendors.fake';
import { InMemoryOrderSales } from '../domain/fakes/in-memory-order-sales.fake';
import { InMemoryVendorLedger } from '../domain/fakes/in-memory-vendor-ledger.fake';
import type { FinanceVendor } from '../domain/finance-vendor.type';
import type { OrderSale } from '../domain/order-sale.type';
import { AccrueOrderSaleUseCase } from './accrue-order-sale.use-case';
import { GetFinanceSettingsUseCase } from './get-finance-settings.use-case';
import { GetFinanceSummaryUseCase } from './get-finance-summary.use-case';
import { GetVendorEarningsUseCase } from './get-vendor-earnings.use-case';
import { ListLedgerEntriesUseCase } from './list-ledger-entries.use-case';
import { ListVendorBalancesUseCase } from './list-vendor-balances.use-case';
import { ProcessFinanceFeedUseCase } from './process-finance-feed.use-case';
import { ReadLedgerEntriesUseCase } from './read-ledger-entries.use-case';
import { RecordLedgerEntryUseCase } from './record-ledger-entry.use-case';
import { ReverseOrderRefundUseCase } from './reverse-order-refund.use-case';
import { UpdateFinanceSettingsUseCase } from './update-finance-settings.use-case';

/** The store every finance unit test knows. */
export const FINANCE_VENDOR_ID = '22222222-2222-4222-8222-222222222222';

/** A store as the tests set it up: active, 12%, with bank details. */
export function financeVendor(
  changes: Partial<FinanceVendor> = {},
): FinanceVendor {
  return {
    id: FINANCE_VENDOR_ID,
    name: { ar: 'ملحمة', en: 'Butcher' },
    suspended: false,
    isPlatform: false,
    commissionBasisPoints: 1200,
    ibanLast4: '1234',
    accountHolderName: 'Butcher LLC',
    ...changes,
  };
}

/** An order of FINANCE_VENDOR_ID, delivered: 736.00 SAR of items (640.00 without VAT), 12%. */
export function orderSale(changes: Partial<OrderSale> = {}): OrderSale {
  return {
    orderId: '33333333-3333-4333-8333-333333333333',
    orderNumber: 'JZ-1001',
    vendorId: FINANCE_VENDOR_ID,
    status: 'delivered',
    commissionBasisPoints: 1200,
    itemsGross: Money.of(73600),
    ...changes,
  };
}

/**
 * Every finance use case on the in-memory fakes, for the unit tests (excluded from the
 * build). The fake transaction runs one outermost transaction at a time, joins an open
 * one, and puts the ledger, feed and audit rows back when the work throws. The clock is
 * Saturday 2026-12-19, 12:00 Riyadh.
 */
export function buildFinanceUseCases() {
  const ledger = new InMemoryVendorLedger();
  const vendors = new InMemoryFinanceVendors();
  vendors.vendors.set(FINANCE_VENDOR_ID, financeVendor());
  const orders = new InMemoryOrderSales();
  const feed = new InMemoryFinanceFeed();
  const settings = new InMemoryFinanceSettings();
  const audit = new InMemoryAuditLog();
  const clock = new FixedClock(new Date('2026-12-19T09:00:00.000Z'));
  let queue: Promise<unknown> = Promise.resolve();
  const inside = new AsyncLocalStorage<true>();
  const transactions: Pick<TransactionRunner, 'run'> = {
    run<T>(work: () => Promise<T>): Promise<T> {
      if (inside.getStore() === true) return work();
      const turn = queue.then(async () => {
        const before = {
          accounts: ledger.accounts,
          entries: ledger.entries,
          completed: feed.completed,
          audit: audit.rows,
        };
        try {
          return await inside.run(true, work);
        } catch (error) {
          ledger.accounts = before.accounts;
          ledger.entries = before.entries;
          feed.completed = before.completed;
          audit.rows = before.audit;
          throw error;
        }
      });
      queue = turn.catch(() => undefined);
      return turn;
    },
  };
  const record = new RecordLedgerEntryUseCase(ledger, transactions);
  const accrue = new AccrueOrderSaleUseCase(orders, vendors, record);
  const reverse = new ReverseOrderRefundUseCase(
    orders,
    ledger,
    accrue,
    record,
    transactions,
  );
  return {
    ledger,
    vendors,
    orders,
    feed,
    settings,
    audit,
    clock,
    transactions,
    record,
    accrue,
    reverse,
    process: new ProcessFinanceFeedUseCase(feed, accrue, reverse, transactions),
    summary: new GetFinanceSummaryUseCase(ledger, vendors),
    balances: new ListVendorBalancesUseCase(ledger, vendors),
    list: new ListLedgerEntriesUseCase(ledger, vendors),
    read: new ReadLedgerEntriesUseCase(ledger, vendors),
    earnings: new GetVendorEarningsUseCase(ledger, vendors, settings, clock),
    getSettings: new GetFinanceSettingsUseCase(settings),
    updateSettings: new UpdateFinanceSettingsUseCase(
      settings,
      transactions,
      audit,
    ),
  };
}
