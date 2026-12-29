// What the admin bookings screens show from a booking (visits.md §2, §3.4, §4.2), pure so the unit test runs it.
import type { BadgeType } from '@/components/ui/badge';
import { timeOf } from '../../lib/date.ts';
import { sar } from '../../lib/money.ts';
import type { AdminVisit, Status } from './types.ts';

type T = (key: string, values?: Record<string, string | number>) => string;
/** «48.00 ر.س» or «مجانية» when the booking is free. */
export const feeOf = (halalas: number, t: T, locale: string) => (halalas === 0 ? t('free') : sar(halalas, locale));
/** «2:00 م – 5:00 م», Riyadh time. */
export const slotOf = (v: Pick<AdminVisit, 'startsAt' | 'endsAt'>, locale: string) => `${timeOf(v.startsAt, locale)} – ${timeOf(v.endsAt, locale)}`;

/** §2: one badge colour per status. */
export const STATUS_BADGE: Record<Status, BadgeType> = {
  pending_payment: 'warning', booked: 'info', checked_in: 'brand', completed: 'success', cancelled: 'danger', no_show: 'neutral', expired: 'neutral',
};

/** §3.4: `refundHalalas` is set on cancelled and expired only; the screens show it there. */
export const refundOf = (v: Pick<AdminVisit, 'status' | 'refundHalalas' | 'refundStatus'>) =>
  (v.status === 'cancelled' || v.status === 'expired') && v.refundHalalas !== null ? { halalas: v.refundHalalas, status: v.refundStatus } : null;

const MOMENTS = ['createdAt', 'bookedAt', 'checkedInAt', 'completedAt', 'cancelledAt', 'noShowAt'] as const;
export type Moment = (typeof MOMENTS)[number];
/** The booking's timeline: each moment it has, in time order. */
export const timelineOf = (v: Pick<AdminVisit, Moment>) =>
  MOMENTS.flatMap((k) => (v[k] ? [{ key: k, at: v[k]! }] : [])).sort((a, b) => a.at.localeCompare(b.at));
