import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  canCancelWithRefund,
  FindCustomerOrderUseCase,
  ReadOrderAdhaTermsUseCase,
} from '@modules/orders';
import { assertAdhaCancelOpen } from '../domain/assert-adha-cancel-open';
import type { CancellationQuote } from '../domain/cancellation-quote.type';
import { ReadRefundableUseCase } from './read-refundable.use-case';

/**
 * What cancelling their order gives a customer back now: everything still refundable.
 * CANCEL_NOT_ALLOWED once the store started preparing; NOT_FOUND for another's order;
 * an Eid al-Adha order after its `cancelUntil` ADHA_CANCEL_WINDOW_CLOSED.
 */
@Injectable()
export class QuoteOrderCancellationUseCase {
  constructor(
    @Inject(FindCustomerOrderUseCase)
    private readonly findOrder: Pick<FindCustomerOrderUseCase, 'execute'>,
    @Inject(ReadRefundableUseCase)
    private readonly readRefundable: Pick<ReadRefundableUseCase, 'execute'>,
    @Inject(ReadOrderAdhaTermsUseCase)
    private readonly adhaTerms: Pick<ReadOrderAdhaTermsUseCase, 'execute'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(userId: string, orderId: string): Promise<CancellationQuote> {
    const order = await this.findOrder.execute(userId, orderId);
    if (!canCancelWithRefund(order, 'customer')) {
      throw new AppError(ErrorCode.CANCEL_NOT_ALLOWED);
    }
    assertAdhaCancelOpen(await this.adhaTerms.execute(order), this.clock.now());
    const { total, card } = await this.readRefundable.execute(order);
    return {
      items: order.subtotal
        .subtract(order.discount)
        .subtract(order.pointsDiscount),
      deliveryFee: order.deliveryFee,
      // shortcut: no cancellation fee (a customer cancels only before preparing, free by default); add an operations setting when the client wants one.
      fee: Money.zero(),
      refund: total,
      originalAllowed: card.halalas > 0,
    };
  }
}
