import type { OccasionRequestStatus } from '../domain/occasion-request-status.type';

/** The admin queue's filters as typed (contract §5.2). */
export type AdminOccasionListQuery = Readonly<{
  status?: OccasionRequestStatus | undefined;
  /** A request number, or part of a customer's name or mobile. */
  q?: string | undefined;
  /** Event days from this one, `yyyy-MM-dd`, included. */
  from?: string | undefined;
  to?: string | undefined;
  /** Only requests whose balance is overdue (`deposit_paid`, marked at `balanceDueAt`). */
  balanceOverdue?: boolean | undefined;
}>;
