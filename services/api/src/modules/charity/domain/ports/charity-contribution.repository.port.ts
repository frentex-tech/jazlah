import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { CharityContribution } from '../charity-contribution.type';
import type { NewCharityContribution } from '../new-charity-contribution.type';

export const CHARITY_CONTRIBUTIONS = Symbol('CHARITY_CONTRIBUTIONS');

/** The contributions (table `charity_contributions`). */
export interface CharityContributionRepository {
  /** The customer's contribution made with this Idempotency-Key; null for none. */
  findByKey(
    userId: string,
    idempotencyKey: string,
  ): Promise<CharityContribution | null>;

  createContribution(
    contribution: NewCharityContribution,
  ): Promise<CharityContribution>;

  findContribution(id: string): Promise<CharityContribution | null>;

  /** The contribution with its row locked; take the sacrifice's lock first. Null for none. */
  lockContribution(id: string): Promise<CharityContribution | null>;

  /** One customer's, newest first. */
  listOfUser(
    userId: string,
    page: PageRequest,
  ): Promise<Page<CharityContribution>>;

  /** One sacrifice's, newest first. */
  listOfSacrifice(
    sacrificeId: string,
    page: PageRequest,
  ): Promise<Page<CharityContribution>>;

  /** The customers with a paid contribution in the sacrifice, each once. */
  paidContributorIds(sacrificeId: string): Promise<string[]>;

  /** A locked pending contribution becomes paid at `at`. */
  markPaid(id: string, at: Date): Promise<void>;

  /** A locked contribution becomes failed: its shares go back. */
  markFailed(id: string): Promise<void>;

  /** The customer's pending contributions still holding shares at `now` (their hold not ended). */
  heldOfUser(userId: string, now: Date): Promise<CharityContribution[]>;

  /** Up to `limit` pending contributions whose hold ended at or before `now`, oldest first. */
  expiredHolds(now: Date, limit: number): Promise<CharityContribution[]>;
}
