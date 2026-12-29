import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { VisitBookingChange } from '../visit-booking-change.type';
import type { VisitBookingDraft } from '../visit-booking-draft.type';
import type { VisitBookingListFilter } from '../visit-booking-list-filter.type';
import type { VisitBooking } from '../visit-booking.type';

/**
 * The visit bookings and their seat counters (visits.md §2, §5.2). Page cursors carry the
 * booking's `startsAt` in place of `createdAt`. Every write joins the caller's transaction.
 */
export interface VisitBookingRepository {
  /** The customer's active booking (D9) of that vendor slot; null for none. */
  findActive(
    userId: string,
    vendorId: string,
    date: string,
    startMinute: number,
  ): Promise<string | null>;
  /**
   * Takes `visitors` seats of the slot with one conditional update, so two bookings of
   * the last seats can't both succeed: null when taken, else the seats still free.
   */
  takeSeats(
    vendorId: string,
    date: string,
    startMinute: number,
    visitors: number,
    capacity: number,
  ): Promise<Readonly<{ remaining: number }> | null>;
  /** Gives `visitors` seats of the slot back (a cancelled or expired booking). */
  releaseSeats(
    vendorId: string,
    date: string,
    startMinute: number,
    visitors: number,
  ): Promise<void>;
  create(draft: VisitBookingDraft): Promise<VisitBooking>;
  find(id: string): Promise<VisitBooking | null>;
  /** `SELECT … FOR UPDATE`, then the row. */
  lockForWrite(id: string): Promise<VisitBooking | null>;
  update(id: string, change: VisitBookingChange): Promise<VisitBooking>;
  /**
   * The customer's bookings: `upcoming` the active ones from `today` on, soonest first;
   * `past` every other one, newest first (§5.2).
   */
  listOfCustomer(
    userId: string,
    when: 'upcoming' | 'past',
    today: string,
    page: PageRequest,
  ): Promise<Page<VisitBooking>>;
  /** The vendor and admin lists: `startsAt` ascending, then id. */
  list(
    filter: VisitBookingListFilter,
    page: PageRequest,
  ): Promise<Page<VisitBooking>>;
  /** Ids of `pending_payment` bookings whose hold ended at `now`. */
  pendingExpired(now: Date, limit: number): Promise<string[]>;
  /** Ids of `booked` bookings starting after `from` and up to `to`. */
  bookedStartingBetween(from: Date, to: Date): Promise<string[]>;
  /** Ids of `checked_in` bookings before `checkedInBefore`, and `booked` ones up to `bookedUpTo` (days). */
  toClose(checkedInBefore: string, bookedUpTo: string): Promise<string[]>;
  /**
   * Ids of `completed` credit-on bookings with a paid, unrefunded fee above 0, completed
   * after `completedAfter` and up to `completedUpTo`, that no animal took the credit of.
   */
  creditLapsed(completedAfter: Date, completedUpTo: Date): Promise<string[]>;
}

export const VISIT_BOOKINGS = Symbol('VISIT_BOOKINGS');
