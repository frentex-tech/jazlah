import { AsyncLocalStorage } from 'node:async_hooks';
import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import { InMemoryFinanceFeed } from '../domain/fakes/in-memory-finance-feed.fake';
import { InMemoryFinanceSettings } from '../domain/fakes/in-memory-finance-settings.fake';
import { InMemoryFinanceVendors } from '../domain/fakes/in-memory-finance-vendors.fake';
import { InMemoryOrderSales } from '../domain/fakes/in-memory-order-sales.fake';
import { InMemoryFinanceReports } from '../domain/fakes/in-memory-finance-reports.fake';
import { InMemoryFinanceStaff } from '../domain/fakes/in-memory-finance-staff.fake';
import { InMemoryVendorLedger } from '../domain/fakes/in-memory-vendor-ledger.fake';
import { InMemoryVendorPayouts } from '../domain/fakes/in-memory-vendor-payouts.fake';
import type { FinanceVendor } from '../domain/finance-vendor.type';
import type { OrderSale } from '../domain/order-sale.type';
import { AccrueOrderSaleUseCase } from './accrue-order-sale.use-case';
import { AccrueVisitEarningUseCase } from './accrue-visit-earning.use-case';
import { GetCodReportUseCase } from './get-cod-report.use-case';
import { GetFinanceSettingsUseCase } from './get-finance-settings.use-case';
import { GetFinanceSummaryUseCase } from './get-finance-summary.use-case';
import { GetSalesReportUseCase } from './get-sales-report.use-case';
import { GetVatReportUseCase } from './get-vat-report.use-case';
import { GetVendorEarningsUseCase } from './get-vendor-earnings.use-case';
import { ListLedgerEntriesUseCase } from './list-ledger-entries.use-case';
import { ListPayoutsUseCase } from './list-payouts.use-case';
import { ListVendorBalancesUseCase } from './list-vendor-balances.use-case';
import { CapUnpaidPayoutsUseCase } from './cap-unpaid-payouts.use-case';
import { MarkPayoutPaidUseCase } from './mark-payout-paid.use-case';
import { ProcessFinanceFeedUseCase } from './process-finance-feed.use-case';
import { ReadLedgerEntriesUseCase } from './read-ledger-entries.use-case';
import { ReadPayoutsUseCase } from './read-payouts.use-case';
import { RecordLedgerEntryUseCase } from './record-ledger-entry.use-case';
import { ReverseOrderRefundUseCase } from './reverse-order-refund.use-case';
import { SchedulePayoutsUseCase } from './schedule-payouts.use-case';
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
  // Entries are recorded in the week the Sunday payout settles (QA M-7: later ones wait).
  ledger.now = new Date('2026-12-19T09:00:00.000Z');
  const vendors = new InMemoryFinanceVendors();
  vendors.vendors.set(FINANCE_VENDOR_ID, financeVendor());
  const orders = new InMemoryOrderSales();
  const feed = new InMemoryFinanceFeed();
  const settings = new InMemoryFinanceSettings();
  const audit = new InMemoryAuditLog();
  const payouts = new InMemoryVendorPayouts();
  const reports = new InMemoryFinanceReports();
  const staff = new InMemoryFinanceStaff();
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
          payouts: payouts.rows,
        };
        try {
          return await inside.run(true, work);
        } catch (error) {
          ledger.accounts = before.accounts;
          ledger.entries = before.entries;
          feed.completed = before.completed;
          audit.rows = before.audit;
          payouts.rows = before.payouts;
          throw error;
        }
      });
      queue = turn.catch(() => undefined);
      return turn;
    },
  };
  const record = new RecordLedgerEntryUseCase(ledger, transactions);
  const cap = new CapUnpaidPayoutsUseCase(ledger, payouts, audit);
  const accrue = new AccrueOrderSaleUseCase(orders, vendors, record);
  const accrueVisit = new AccrueVisitEarningUseCase(vendors, record);
  const reverse = new ReverseOrderRefundUseCase(
    orders,
    ledger,
    accrue,
    record,
    transactions,
  );
  return {
    ledger,
    payouts,
    reports,
    staff,
    vendors,
    orders,
    feed,
    settings,
    audit,
    clock,
    transactions,
    record,
    accrue,
    accrueVisit,
    reverse,
    process: new ProcessFinanceFeedUseCase(
      feed,
      accrue,
      reverse,
      accrueVisit,
      transactions,
    ),
    summary: new GetFinanceSummaryUseCase(ledger, vendors),
    balances: new ListVendorBalancesUseCase(ledger, vendors),
    list: new ListLedgerEntriesUseCase(ledger, vendors, payouts),
    read: new ReadLedgerEntriesUseCase(ledger, vendors, payouts),
    earnings: new GetVendorEarningsUseCase(
      ledger,
      vendors,
      settings,
      payouts,
      clock,
    ),
    schedule: new SchedulePayoutsUseCase(
      ledger,
      payouts,
      vendors,
      settings,
      transactions,
      clock,
      cap,
    ),
    listPayouts: new ListPayoutsUseCase(payouts, vendors, staff),
    readPayouts: new ReadPayoutsUseCase(payouts, vendors, staff),
    markPaid: new MarkPayoutPaidUseCase(
      payouts,
      vendors,
      staff,
      record,
      transactions,
      audit,
      clock,
      cap,
    ),
    salesReport: new GetSalesReportUseCase(ledger, vendors),
    vatReport: new GetVatReportUseCase(reports),
    codReport: new GetCodReportUseCase(reports),
    getSettings: new GetFinanceSettingsUseCase(settings),
    updateSettings: new UpdateFinanceSettingsUseCase(
      settings,
      transactions,
      audit,
    ),
  };
}
