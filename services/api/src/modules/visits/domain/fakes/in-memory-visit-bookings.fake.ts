import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { VisitBookingRepository } from '../ports/visit-bookings.port';
import type { VisitBookingChange } from '../visit-booking-change.type';
import type { VisitBookingDraft } from '../visit-booking-draft.type';
import type { VisitBookingListFilter } from '../visit-booking-list-filter.type';
import type { VisitBooking } from '../visit-booking.type';

const ACTIVE = new Set(['pending_payment', 'booked', 'checked_in']);

/** VisitBookingRepository in memory, for unit tests: rows and seat counters per slot. */
export class InMemoryVisitBookings implements VisitBookingRepository {
  rows: VisitBooking[] = [];
  readonly seats = new Map<string, number>();
  private nextId = 1;

  /** Stores a booking as given, filling what a test leaves out. */
  seed(fields: Partial<VisitBooking> = {}): VisitBooking {
    const startsAt = fields.startsAt ?? new Date('2027-01-10T07:00:00.000Z');
    const id = fields.id ?? `booking-${this.nextId++}`;
    const row: VisitBooking = {
      id,
      number: 1000 + this.rows.length + 1,
      userId: 'user-1',
      vendorId: 'vendor-1',
      date: '2027-01-10',
      startMinute: 600,
      endMinute: 660,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 3_600_000),
      visitors: 2,
      status: 'booked',
      feeHalalas: 5_000,
      feeCreditAvailable: false,
      feePaidWith: 'card',
      feePaidAt: new Date('2027-01-01T07:00:00.000Z'),
      paymentExpiresAt: null,
      bookedAt: new Date('2027-01-01T07:00:00.000Z'),
      checkedInAt: null,
      completedAt: null,
      cancelledAt: null,
      noShowAt: null,
      cancelledBy: null,
      cancelReason: null,
      refundHalalas: null,
      refundStatus: null,
      createdAt: new Date('2027-01-01T07:00:00.000Z'),
      ...fields,
    };
    this.rows = [...this.rows, row];
    return row;
  }

  seatsOf(vendorId: string, date: string, startMinute: number): number {
    return this.seats.get(`${vendorId}|${date}|${startMinute}`) ?? 0;
  }

  findActive(
    userId: string,
    vendorId: string,
    date: string,
    startMinute: number,
  ): Promise<string | null> {
    const row = this.rows.find(
      (booking) =>
        booking.userId === userId &&
        booking.vendorId === vendorId &&
        booking.date === date &&
        booking.startMinute === startMinute &&
        ACTIVE.has(booking.status),
    );
    return Promise.resolve(row?.id ?? null);
  }

  takeSeats(
    vendorId: string,
    date: string,
    startMinute: number,
    visitors: number,
    capacity: number,
  ): Promise<Readonly<{ remaining: number }> | null> {
    const taken = this.seatsOf(vendorId, date, startMinute);
    if (taken + visitors > capacity)
      return Promise.resolve({ remaining: Math.max(0, capacity - taken) });
    this.seats.set(`${vendorId}|${date}|${startMinute}`, taken + visitors);
    return Promise.resolve(null);
  }

  releaseSeats(
    vendorId: string,
    date: string,
    startMinute: number,
    visitors: number,
  ): Promise<void> {
    const taken = this.seatsOf(vendorId, date, startMinute);
    this.seats.set(
      `${vendorId}|${date}|${startMinute}`,
      Math.max(0, taken - visitors),
    );
    return Promise.resolve();
  }

  create(draft: VisitBookingDraft): Promise<VisitBooking> {
    return Promise.resolve(
      this.seed({
        ...draft,
        feePaidWith: null,
        feePaidAt: null,
        bookedAt: null,
      }),
    );
  }

  find(id: string): Promise<VisitBooking | null> {
    return Promise.resolve(this.rows.find((row) => row.id === id) ?? null);
  }

  lockForWrite(id: string): Promise<VisitBooking | null> {
    return this.find(id);
  }

  update(id: string, change: VisitBookingChange): Promise<VisitBooking> {
    this.rows = this.rows.map((row) =>
      row.id === id ? { ...row, ...change } : row,
    );
    return this.find(id) as Promise<VisitBooking>;
  }

  listOfCustomer(
    userId: string,
    when: 'upcoming' | 'past',
    today: string,
    page: PageRequest,
  ): Promise<Page<VisitBooking>> {
    const upcoming = (row: VisitBooking) =>
      ACTIVE.has(row.status) && row.date >= today;
    const items = this.rows
      .filter(
        (row) =>
          row.userId === userId && upcoming(row) === (when === 'upcoming'),
      )
      .sort((a, b) =>
        when === 'upcoming'
          ? a.startsAt.getTime() - b.startsAt.getTime()
          : b.startsAt.getTime() - a.startsAt.getTime(),
      );
    return Promise.resolve(firstPage(items, page));
  }

  list(
    filter: VisitBookingListFilter,
    page: PageRequest,
  ): Promise<Page<VisitBooking>> {
    const items = this.rows
      .filter(
        (row) =>
          (filter.vendorId === undefined || row.vendorId === filter.vendorId) &&
          (filter.statuses === undefined ||
            filter.statuses.includes(row.status)) &&
          (filter.from === undefined || row.date >= filter.from) &&
          (filter.to === undefined || row.date <= filter.to) &&
          (!filter.bookedOnly || row.bookedAt !== null),
      )
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    return Promise.resolve(firstPage(items, page));
  }

  pendingExpired(now: Date, limit: number): Promise<string[]> {
    return Promise.resolve(
      this.rows
        .filter(
          (row) =>
            row.status === 'pending_payment' &&
            row.paymentExpiresAt !== null &&
            row.paymentExpiresAt <= now,
        )
        .slice(0, limit)
        .map((row) => row.id),
    );
  }

  bookedStartingBetween(from: Date, to: Date): Promise<string[]> {
    return Promise.resolve(
      this.rows
        .filter(
          (row) =>
            row.status === 'booked' &&
            row.startsAt > from &&
            row.startsAt <= to,
        )
        .map((row) => row.id),
    );
  }

  toClose(checkedInBefore: string, bookedUpTo: string): Promise<string[]> {
    return Promise.resolve(
      this.rows
        .filter(
          (row) =>
            (row.status === 'checked_in' && row.date < checkedInBefore) ||
            (row.status === 'booked' && row.date <= bookedUpTo),
        )
        .map((row) => row.id),
    );
  }

  /** Leaves the animals check to the caller (the use case asks `hasTakenCredit`). */
  creditLapsed(completedAfter: Date, completedUpTo: Date): Promise<string[]> {
    return Promise.resolve(
      this.rows
        .filter(
          (row) =>
            row.status === 'completed' &&
            row.feeCreditAvailable &&
            row.feeHalalas > 0 &&
            row.feePaidAt !== null &&
            row.refundStatus === null &&
            row.completedAt !== null &&
            row.completedAt > completedAfter &&
            row.completedAt <= completedUpTo,
        )
        .map((row) => row.id),
    );
  }
}

// shortcut: the first page only (cursors are the Prisma repository's, covered by e2e).
function firstPage(
  items: VisitBooking[],
  page: PageRequest,
): Page<VisitBooking> {
  return { items: items.slice(0, page.limit), nextCursor: null };
}
