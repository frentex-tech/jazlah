import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  FINANCE_FEED,
  type FinanceFeed,
} from '../domain/ports/finance-feed.port';
import { AccrueOrderSaleUseCase } from './accrue-order-sale.use-case';
import { AccrueVisitEarningUseCase } from './accrue-visit-earning.use-case';
import { ReverseOrderRefundUseCase } from './reverse-order-refund.use-case';

/**
 * Records every pending feed entry, sales, then visit earnings, then refunds, each in one transaction with
 * marking it recorded. A refund whose order is still on its way stays pending for the
 * next run. A failure stops the batch and the next run retries it.
 *
 * shortcut: waiting refunds stay in the outbox's batch of 100; if that many ever wait at
 * once (orders stuck before delivery), newer refunds stall: then park waiting ones aside.
 */
@Injectable()
export class ProcessFinanceFeedUseCase {
  constructor(
    @Inject(FINANCE_FEED) private readonly feed: FinanceFeed,
    private readonly accrue: AccrueOrderSaleUseCase,
    private readonly reverse: ReverseOrderRefundUseCase,
    private readonly accrueVisit: AccrueVisitEarningUseCase,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  async execute(): Promise<void> {
    for (const sale of await this.feed.pendingSales()) {
      await this.transactions.run(async () => {
        await this.accrue.execute(sale.orderId);
        await this.feed.complete(sale.id);
      });
    }
    for (const earning of await this.feed.pendingVisitEarnings()) {
      await this.transactions.run(async () => {
        await this.accrueVisit.execute(earning);
        await this.feed.complete(earning.id);
      });
    }
    for (const refund of await this.feed.pendingRefunds()) {
      await this.transactions.run(async () => {
        if (await this.reverse.execute(refund))
          await this.feed.complete(refund.id);
      });
    }
  }
}
