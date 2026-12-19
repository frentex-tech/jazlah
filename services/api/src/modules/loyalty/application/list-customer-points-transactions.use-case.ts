import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PageRequest } from '@common/pagination/page-request.type';
import {
  CUSTOMER_LOOKUP,
  type CustomerLookup,
} from '../domain/ports/customer-lookup.port';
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

/** A customer's points history, for the admin; NOT_FOUND for an unknown customer. */
@Injectable()
export class ListCustomerPointsTransactionsUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
    @Inject(CUSTOMER_LOOKUP) private readonly customers: CustomerLookup,
    @Inject(POINTS_ORDER_REFERENCES)
    private readonly references: PointsOrderReferences,
  ) {}

  async execute(userId: string, page: PageRequest): Promise<PointsHistoryView> {
    if (!(await this.customers.exists(userId)))
      throw new AppError(ErrorCode.NOT_FOUND);
    return readPointsHistory(this.ledger, this.references, userId, page);
  }
}
