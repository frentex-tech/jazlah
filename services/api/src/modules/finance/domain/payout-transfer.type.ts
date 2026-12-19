/** The bank transfer an admin records on a payout. */
export type PayoutTransfer = Readonly<{
  transferRef: string;
  paidAt: Date;
  paidById: string;
}>;
