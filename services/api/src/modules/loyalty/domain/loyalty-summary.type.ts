/** The programme's totals (admin «النقاط والمكافآت»). */
export type LoyaltySummary = Readonly<{
  issuedPoints: number;
  redeemedPoints: number;
  expiredPoints: number;
  outstandingPoints: number;
  membersCount: number;
}>;
