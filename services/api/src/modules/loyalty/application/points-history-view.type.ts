import type { Page } from '@common/pagination/page.type';
import type { PointsOrderReference } from '../domain/points-order-reference.type';
import type { PointsTransaction } from '../domain/points-transaction.type';

/** A page of a customer's points entries, with the orders they are about, by order id. */
export type PointsHistoryView = Readonly<{
  page: Page<PointsTransaction>;
  orders: ReadonlyMap<string, PointsOrderReference>;
}>;
