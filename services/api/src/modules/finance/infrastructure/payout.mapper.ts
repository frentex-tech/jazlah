import { Money } from '@common/money/money';
import type { Payout } from '../domain/payout.type';
import type { PayoutStatus } from '../domain/payout-status.type';

/** A `vendor_payouts` row as the repository reads it. */
type PayoutRow = Readonly<{
  id: string;
  number: number;
  vendorId: string;
  amountHalalas: bigint;
  status: PayoutStatus;
  periodStart: Date;
  periodEnd: Date;
  scheduledFor: Date;
  transferRef: string | null;
  paidAt: Date | null;
  paidById: string | null;
  createdAt: Date;
}>;

/** A `date` column (UTC midnight in Prisma) as `yyyy-MM-dd`. */
export function dayOf(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** `yyyy-MM-dd` as the value of a `date` column. */
export function dateColumn(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

/** A payout row as a payout: its number as `P-0001`, amounts as `Money`. */
export function toPayout(row: PayoutRow): Payout {
  return {
    id: row.id,
    number: `P-${String(row.number).padStart(4, '0')}`,
    vendorId: row.vendorId,
    amount: Money.of(Number(row.amountHalalas)),
    status: row.status,
    periodStart: dayOf(row.periodStart),
    periodEnd: dayOf(row.periodEnd),
    scheduledFor: dayOf(row.scheduledFor),
    transferRef: row.transferRef,
    paidAt: row.paidAt,
    paidById: row.paidById,
    createdAt: row.createdAt,
  };
}
