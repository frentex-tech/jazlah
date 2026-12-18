import { Inject, Injectable } from '@nestjs/common';
import type { PageRequest } from '@common/pagination/page-request.type';
import {
  POINTS_LEDGER,
  type PointsLedgerRepository,
} from '../domain/ports/points-ledger.repository.port';
import {
  POINTS_ORDER_REFERENCES,
  type PointsOrderReferences,
} from '../domain/ports/points-order-references.port';
import type { PointsHistoryView } from './points-history-view.type';
import { readPointsHistory } from './read-points-history';

/** The signed-in customer's points history, newest first, with the orders named (FR-LOY-03). */
@Injectable()
export class ListPointsTransactionsUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
    @Inject(POINTS_ORDER_REFERENCES)
    private readonly references: PointsOrderReferences,
  ) {}

  execute(userId: string, page: PageRequest): Promise<PointsHistoryView> {
    return readPointsHistory(this.ledger, this.references, userId, page);
  }
}
