import type { Money } from '@common/money/money';

/** A payout to make: once per store and payout day. Days are Riyadh `yyyy-MM-dd`. */
export type NewPayout = Readonly<{
  vendorId: string;
  amount: Money;
  status: 'scheduled' | 'on_hold';
  periodStart: string;
  periodEnd: string;
  scheduledFor: string;
}>;
