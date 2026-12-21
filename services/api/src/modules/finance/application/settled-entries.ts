import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { LedgerEntry } from '../domain/ledger-entry.type';
import type { VendorPayoutsRepository } from '../domain/ports/vendor-payouts.repository.port';
import type { LedgerEntryView } from './ledger-entry-view.type';

/**
 * The store's entries, each settled once recorded before Riyadh midnight after the last
 * day of its latest paid payout's period (QA R-M-3): a payout covers its period, not
 * what arrived before it was made.
 */
export async function settledEntries(
  payouts: Pick<VendorPayoutsRepository, 'settledThrough'>,
  vendorId: string,
  entries: readonly LedgerEntry[],
): Promise<LedgerEntryView[]> {
  const through = await payouts.settledThrough(vendorId);
  const cutoff =
    through === null
      ? null
      : RiyadhCalendar.startOf(RiyadhCalendar.addDays(through, 1));
  return entries.map((entry) => ({
    ...entry,
    settled:
      entry.kind === 'payout' || (cutoff !== null && entry.createdAt < cutoff),
  }));
}
