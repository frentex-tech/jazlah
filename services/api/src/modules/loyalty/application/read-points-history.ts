import type { PageRequest } from '@common/pagination/page-request.type';
import type { PointsLedgerRepository } from '../domain/ports/points-ledger.repository.port';
import type { PointsOrderReferences } from '../domain/ports/points-order-references.port';
import type { PointsHistoryView } from './points-history-view.type';

/** One page of a customer's entries with their orders named; shared by the customer's and the admin's reads. */
export async function readPointsHistory(
  ledger: Pick<PointsLedgerRepository, 'list'>,
  references: PointsOrderReferences,
  userId: string,
  request: PageRequest,
): Promise<PointsHistoryView> {
  const page = await ledger.list(userId, request);
  const orderIds = page.items.flatMap(({ orderId }) =>
    orderId === null ? [] : [orderId],
  );
  return { page, orders: await references.find(orderIds) };
}
