import type { PayoutStatus } from './payout-status.type';

/** Which payouts a list keeps; null keeps all. `from`/`to` bound the period's last day (Riyadh `yyyy-MM-dd`, included). */
export type PayoutFilter = Readonly<{
  status: PayoutStatus | null;
  vendorId: string | null;
  from: string | null;
  to: string | null;
}>;
