import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import {
  POINTS_LEDGER,
  type PointsLedgerRepository,
} from '../domain/ports/points-ledger.repository.port';
import type { PointsTransaction } from '../domain/points-transaction.type';

/** The signed-in customer's points history, newest first (FR-LOY-03). */
@Injectable()
export class ListPointsTransactionsUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
  ) {}

  execute(userId: string, page: PageRequest): Promise<Page<PointsTransaction>> {
    return this.ledger.list(userId, page);
  }
}
