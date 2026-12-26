import type { SellerApplicationStatus } from './seller-application-status.type';

/** A seller application as an approve or reject needs it, read under its row lock. */
export type SellerApplicationForDecision = Readonly<{
  id: string;
  userId: string;
  status: SellerApplicationStatus;
  /** The applicant's name, the audit row's label; null when they have none. */
  applicantName: string | null;
}>;
