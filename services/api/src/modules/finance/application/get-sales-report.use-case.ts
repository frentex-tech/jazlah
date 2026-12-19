import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import {
  FINANCE_VENDORS,
  type FinanceVendors,
} from '../domain/ports/finance-vendors.port';
import {
  VENDOR_LEDGER,
  type VendorLedgerRepository,
} from '../domain/ports/vendor-ledger.repository.port';
import type { SalesRow } from '../domain/sales-row.type';
import { instantRangeOf } from './instant-range-of';
import type { SalesReport } from './sales-report.type';

/**
 * The stores' sales and Jazlah's commission in Riyadh days `from` to `to`, from the
 * ledger (sales without VAT minus refunds): every day of the range in order, or each
 * store with entries, most sales first. Not paged (also the CSV export's). The
 * platform's own store keeps no ledger and is not in it.
 */
@Injectable()
export class GetSalesReportUseCase {
  constructor(
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
  ) {}

  async execute(
    from: CalendarDate,
    to: CalendarDate,
    groupBy: 'day' | 'vendor',
  ): Promise<SalesReport> {
    const range = instantRangeOf(from, to);
    const rows =
      groupBy === 'day'
        ? await this.byDay(from, to, range)
        : await this.byVendor(range);
    return { rows, total: totalOf(rows) };
  }

  private async byDay(
    from: CalendarDate,
    to: CalendarDate,
    range: ReturnType<typeof instantRangeOf>,
  ): Promise<SalesReport['rows']> {
    const found = new Map(
      (await this.ledger.salesByDay(range)).map((row) => [row.key, row]),
    );
    return Array.from(
      { length: RiyadhCalendar.daysBetween(from, to) + 1 },
      (_, index) => ({
        orders: found.get(String(index))?.orders ?? 0,
        sales: found.get(String(index))?.sales ?? Money.zero(),
        commission: found.get(String(index))?.commission ?? Money.zero(),
        key: RiyadhCalendar.addDays(from, index),
        vendorName: null,
      }),
    );
  }

  private async byVendor(
    range: ReturnType<typeof instantRangeOf>,
  ): Promise<SalesReport['rows']> {
    const rows = await this.ledger.salesByVendor(range);
    const vendors = await this.vendors.byIds(rows.map((row) => row.key));
    return rows
      .map((row) => ({
        ...row,
        vendorName: vendors.get(row.key)?.name ?? { ar: '', en: '' },
      }))
      .sort((a, b) => b.sales.compare(a.sales) || a.key.localeCompare(b.key));
  }
}

function totalOf(rows: readonly SalesRow[]): SalesRow {
  return {
    key: 'total',
    orders: rows.reduce((sum, row) => sum + row.orders, 0),
    sales: Money.sum(rows.map((row) => row.sales)),
    commission: Money.sum(rows.map((row) => row.commission)),
  };
}
