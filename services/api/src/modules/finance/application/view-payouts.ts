import type { Payout } from '../domain/payout.type';
import type { FinanceStaff } from '../domain/ports/finance-staff.port';
import type { FinanceVendors } from '../domain/ports/finance-vendors.port';
import type { PayoutView } from './payout-view.type';

/** The payouts with their stores' names and IBANs, and who paid them. */
export async function viewPayouts(
  payouts: readonly Payout[],
  vendors: FinanceVendors,
  staff: FinanceStaff,
): Promise<PayoutView[]> {
  const stores = await vendors.byIds(payouts.map((payout) => payout.vendorId));
  const names = await staff.namesOf(
    payouts.flatMap((payout) =>
      payout.paidById === null ? [] : [payout.paidById],
    ),
  );
  return payouts.map((payout) => {
    const store = stores.get(payout.vendorId);
    return {
      ...payout,
      vendorName: store?.name ?? { ar: '', en: '' },
      ibanLast4: store?.ibanLast4 ?? null,
      paidBy:
        payout.paidById === null
          ? null
          : { id: payout.paidById, name: names.get(payout.paidById) ?? '' },
    };
  });
}
