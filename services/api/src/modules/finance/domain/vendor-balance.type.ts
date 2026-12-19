import type { Money } from '@common/money/money';

/** A store's account as the balances list shows it. */
export type VendorBalance = Readonly<{
  vendorId: string;
  /** All its sales so far, net of VAT, minus refunds. */
  sales: Money;
  /** All Jazlah's commission on them so far (positive is earned). */
  commission: Money;
  balance: Money;
  createdAt: Date;
}>;
