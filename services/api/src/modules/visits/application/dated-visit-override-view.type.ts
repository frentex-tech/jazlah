import type { VisitSlot } from '../domain/visit-slot.type';

/** A date override as the vendor sees it, with the bookings it keeps (§3.6). */
export type DatedVisitOverrideView = Readonly<{
  date: string;
  closed: boolean;
  slots: readonly VisitSlot[];
  keptBookings: number;
}>;
