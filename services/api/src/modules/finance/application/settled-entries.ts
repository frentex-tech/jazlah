import type { LedgerEntry } from '../domain/ledger-entry.type';
import type { VendorPayoutsRepository } from '../domain/ports/vendor-payouts.repository.port';
import type { LedgerEntryView } from './ledger-entry-view.type';

/** The store's entries, each settled once recorded no later than its latest paid payout was made. */
export async function settledEntries(
  payouts: Pick<VendorPayoutsRepository, 'settledUntil'>,
  vendorId: string,
  entries: readonly LedgerEntry[],
): Promise<LedgerEntryView[]> {
  const until = await payouts.settledUntil(vendorId);
  return entries.map((entry) => ({
    ...entry,
    settled:
      entry.kind === 'payout' || (until !== null && entry.createdAt <= until),
  }));
}
