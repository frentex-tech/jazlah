import { Money } from '@common/money/money';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { NewPayout } from '../new-payout.type';
import type { Payout } from '../payout.type';
import type { PayoutFilter } from '../payout-filter.type';
import type { PayoutTransfer } from '../payout-transfer.type';
import type { VendorPayoutsRepository } from '../ports/vendor-payouts.repository.port';

/**
 * VendorPayoutsRepository in memory (unit tests only): numbered from 1, `createdAt` from
 * `now` (one second apart), unique per store and payout day. `rows` is replaced on
 * every write, so a fake transaction can put it back.
 */
export class InMemoryVendorPayouts implements VendorPayoutsRepository {
  rows: readonly Payout[] = [];
  now = new Date('2026-12-20T09:00:00.000Z');

  createIfAbsent(payout: NewPayout): Promise<boolean> {
    if (
      this.rows.some(
        (row) =>
          row.vendorId === payout.vendorId &&
          row.scheduledFor === payout.scheduledFor,
      )
    ) {
      return Promise.resolve(false);
    }
    const number = this.rows.length + 1;
    this.rows = [
      ...this.rows,
      {
        ...payout,
        id: `payout-${number}`,
        number: `P-${String(number).padStart(4, '0')}`,
        transferRef: null,
        paidAt: null,
        paidById: null,
        createdAt: new Date(this.now),
      },
    ];
    this.now = new Date(this.now.getTime() + 1000);
    return Promise.resolve(true);
  }

  unpaidTotal(vendorId: string): Promise<Money> {
    return Promise.resolve(
      Money.sum(
        this.rows
          .filter((row) => row.vendorId === vendorId && row.status !== 'paid')
          .map((row) => row.amount),
      ),
    );
  }

  unpaid(vendorId: string): Promise<Payout[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => row.vendorId === vendorId && row.status !== 'paid')
        .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor)),
    );
  }

  unpaidVendorIds(): Promise<string[]> {
    return Promise.resolve([
      ...new Set(
        this.rows
          .filter((row) => row.status !== 'paid')
          .map((row) => row.vendorId),
      ),
    ]);
  }

  lowerAmount(id: string, amount: Money): Promise<boolean> {
    const row = this.rows.find((r) => r.id === id);
    if (row === undefined || row.status === 'paid' || amount.halalas <= 0) {
      return Promise.resolve(false);
    }
    this.rows = this.rows.map((r) => (r.id === id ? { ...r, amount } : r));
    return Promise.resolve(true);
  }

  removeUnpaid(id: string): Promise<boolean> {
    const row = this.rows.find((r) => r.id === id);
    if (row === undefined || row.status === 'paid') {
      return Promise.resolve(false);
    }
    this.rows = this.rows.filter((r) => r.id !== id);
    return Promise.resolve(true);
  }

  existsOn(vendorId: string, scheduledFor: string): Promise<boolean> {
    return Promise.resolve(
      this.rows.some(
        (row) => row.vendorId === vendorId && row.scheduledFor === scheduledFor,
      ),
    );
  }

  countScheduled(): Promise<number> {
    return Promise.resolve(
      this.rows.filter((row) => row.status === 'scheduled').length,
    );
  }

  nextScheduled(vendorId: string): Promise<Payout | null> {
    return Promise.resolve(
      this.rows
        .filter(
          (row) => row.vendorId === vendorId && row.status === 'scheduled',
        )
        .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor))[0] ??
        null,
    );
  }

  find(id: string): Promise<Payout | null> {
    return Promise.resolve(this.rows.find((row) => row.id === id) ?? null);
  }

  markPaid(id: string, transfer: PayoutTransfer): Promise<Payout | null> {
    const row = this.rows.find((r) => r.id === id);
    if (row?.status !== 'scheduled') return Promise.resolve(null);
    const paid: Payout = { ...row, ...transfer, status: 'paid' };
    this.rows = this.rows.map((r) => (r.id === id ? paid : r));
    return Promise.resolve(paid);
  }

  syncHolds(suspendedVendorIds: readonly string[]): Promise<void> {
    this.rows = this.rows.map((row) => {
      if (row.status === 'paid') return row;
      const held = suspendedVendorIds.includes(row.vendorId);
      return { ...row, status: held ? 'on_hold' : 'scheduled' };
    });
    return Promise.resolve();
  }

  list(filter: PayoutFilter, page: PageRequest): Promise<Page<Payout>> {
    return Promise.resolve(keysetPage(this.kept(filter), page));
  }

  listAll(filter: PayoutFilter): Promise<Payout[]> {
    return Promise.resolve(
      this.kept(filter).sort(
        (a, b) =>
          a.periodEnd.localeCompare(b.periodEnd) ||
          a.createdAt.getTime() - b.createdAt.getTime(),
      ),
    );
  }

  settledThrough(vendorId: string): Promise<string | null> {
    return Promise.resolve(
      this.latestPeriodEnd(
        this.rows.filter(
          (row) => row.vendorId === vendorId && row.status === 'paid',
        ),
      ),
    );
  }

  lastPeriodEnd(vendorId: string): Promise<string | null> {
    return Promise.resolve(
      this.latestPeriodEnd(
        this.rows.filter((row) => row.vendorId === vendorId),
      ),
    );
  }

  private latestPeriodEnd(rows: readonly Payout[]): string | null {
    return rows.reduce<string | null>(
      (latest, row) =>
        latest === null || row.periodEnd > latest ? row.periodEnd : latest,
      null,
    );
  }

  private kept(filter: PayoutFilter): Payout[] {
    return this.rows.filter(
      (row) =>
        (filter.status === null || row.status === filter.status) &&
        (filter.vendorId === null || row.vendorId === filter.vendorId) &&
        (filter.from === null || row.periodEnd >= filter.from) &&
        (filter.to === null || row.periodEnd <= filter.to),
    );
  }
}
