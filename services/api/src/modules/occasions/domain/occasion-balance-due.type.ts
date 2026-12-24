/** A `deposit_paid` request whose balance is still due, with the moment it falls due (contract §6.3). */
export type OccasionBalanceDue = Readonly<{
  id: string;
  balanceDueAt: Date;
}>;
