import type { CalendarDate } from '@common/time/calendar-date.type';

/** The slaughter list's file name (contract §5.2): `jazlah-adha-<date>[-<first 8 characters of the vendor id>].csv`. */
export function adhaExportFileNameOf(
  date: CalendarDate,
  vendorId: string | undefined,
): string {
  return `jazlah-adha-${date}${vendorId === undefined ? '' : `-${vendorId.slice(0, 8)}`}.csv`;
}
