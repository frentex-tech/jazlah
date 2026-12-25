import type { Money } from '@common/money/money';
import type { NewRefund } from '../new-refund.type';
import type { RefundRecord } from '../refund-record.type';

export const REFUND_REPOSITORY = Symbol('REFUND_REPOSITORY');

/** Orders' refunds (`order_refunds`). Joins the caller's transaction. */
export interface RefundRepository {
  create(refund: NewRefund): Promise<RefundRecord>;
  find(id: string): Promise<RefundRecord | null>;
  /** An order's refunds, oldest first. */
  listOf(orderId: string): Promise<RefundRecord[]>;
  /** Card refunds waiting for the provider, oldest first. */
  pendingCard(limit: number): Promise<RefundRecord[]>;
  /** Card refunds that failed or have been pending past `overdueBefore`, oldest first. */
  listStuckCard(overdueBefore: Date, limit: number): Promise<RefundRecord[]>;
  /** Moves a pending refund to succeeded; false when it was no longer pending. */
  markSucceeded(id: string): Promise<boolean>;
  /** A pending refund as `failed`, once: false when it was no longer pending. */
  markFailed(id: string): Promise<boolean>;
  /** The refunds not failed made in [from, to). */
  sumBetween(from: Date, to: Date): Promise<Money>;
  /** The refunds not failed made in [from, to), oldest first (the VAT report, QA M-8). */
  listBetween(from: Date, to: Date): Promise<RefundRecord[]>;
  /** The succeeded refunds of each of these orders; an order without one is left out. */
  sumSucceededByOrder(orderIds: readonly string[]): Promise<Map<string, Money>>;
}
