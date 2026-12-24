import { Money } from '@common/money/money';
import { toLocalSaudiPhoneNumber } from '@common/phone/to-local-saudi-phone-number';
import type { CsvLanguage } from '@common/text/csv-language.type';
import { toCsv } from '@common/text/to-csv';
import { orderWindowOf, type AdhaOrder } from '@modules/orders';
import { ADHA_CSV_LABELS } from './adha-csv-labels.constants';
import type { AdhaSlotTimes } from './adha-slot-times.type';
import { toTimeOfDay } from './to-time-of-day';

/**
 * A season day's slaughter list (contract §5.2) through `toCsv` (a BOM, CRLF, formula-safe
 * cells): one row per order line, by slot start then order number, in `lang`. The store
 * column only when `withStore` (no vendor chosen); the phone in its local form, so it needs
 * no formula escape (QA P-9). Payment: an unpaid order is awaiting;
 * one refunded in full refunded, in part partly refunded; otherwise paid.
 */
export function toAdhaDayCsv(
  orders: readonly AdhaOrder[],
  slots: ReadonlyMap<string, AdhaSlotTimes>,
  lang: CsvLanguage,
  withStore: boolean,
): string {
  const labels = ADHA_CSV_LABELS[lang];
  const slotOf = (order: AdhaOrder) =>
    order.adhaSlotId === null ? undefined : slots.get(order.adhaSlotId);
  const sorted = [...orders].sort(
    (a, b) =>
      (slotOf(a)?.startMinute ?? 0) - (slotOf(b)?.startMinute ?? 0) ||
      a.number.localeCompare(b.number),
  );
  const rows = sorted.flatMap((order) => {
    const slot = slotOf(order);
    const shown = orderWindowOf(
      order,
      slot === undefined
        ? null
        : {
            slotStart: toTimeOfDay(slot.startMinute),
            slotEnd: toTimeOfDay(slot.endMinute),
          },
    );
    const window = shown === null ? '' : `${shown.start}–${shown.end}`;
    return order.items.map((item) => [
      order.number,
      ...(withStore ? [order.vendor.name[lang]] : []),
      order.customer.name,
      toLocalSaudiPhoneNumber(order.customer.phone),
      item.names.name[lang],
      item.names.size.tag?.[lang] ??
        `${item.names.size.approxWeightGrams} ${labels.grams}`,
      String(item.quantity),
      item.names.cutting?.name[lang] ?? labels.noCut,
      labels.method[order.fulfilment],
      window,
      addressOf(order, labels.storePickup),
      [order.notes, item.notes]
        .filter((note): note is string => note !== null && note.trim() !== '')
        .join(' · '),
      paymentOf(order, labels.payment),
    ]);
  });
  const { header } = labels;
  return toCsv(
    [header.number, ...(withStore ? [header.store] : []), ...header.rest],
    rows,
  );
}

/** The delivery address as placed, its parts joined; the store pickup cell for a pickup. */
function addressOf(order: AdhaOrder, storePickup: string): string {
  if (order.fulfilment === 'pickup' || order.address === null)
    return storePickup;
  const { street, building, district, city, shortNationalAddress, label } =
    order.address;
  const parts = [street, building, district, city, shortNationalAddress].filter(
    (part): part is string => part !== null && part.trim() !== '',
  );
  return parts.length === 0 ? label : parts.join('، ');
}

function paymentOf(
  order: AdhaOrder,
  labels: (typeof ADHA_CSV_LABELS)[CsvLanguage]['payment'],
): string {
  if (order.status === 'pending_payment') return labels.awaiting;
  if (!order.refunded.isGreaterThan(Money.zero())) return labels.paid;
  return order.refunded.isLessThan(order.total)
    ? labels.partlyRefunded
    : labels.refunded;
}
