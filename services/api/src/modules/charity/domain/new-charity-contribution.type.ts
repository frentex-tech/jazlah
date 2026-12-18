import type { CharityContribution } from './charity-contribution.type';

/** A pending contribution, holding its shares until `expiresAt`. */
export type NewCharityContribution = Pick<
  CharityContribution,
  | 'userId'
  | 'sacrificeId'
  | 'shares'
  | 'amount'
  | 'intention'
  | 'onBehalfOf'
  | 'createdAt'
> &
  Readonly<{ expiresAt: Date; idempotencyKey: string }>;
