import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { canCancelWithRefund, FindCustomerOrderUseCase } from '@modules/orders';
import type { CancellationQuote } from '../domain/cancellation-quote.type';
import { ReadRefundableUseCase } from './read-refundable.use-case';

/**
 * What cancelling their order gives a customer back now: everything still refundable.
 * CANCEL_NOT_ALLOWED once the store started preparing; NOT_FOUND for another's order.
 */
@Injectable()
export class QuoteOrderCancellationUseCase {
  constructor(
    @Inject(FindCustomerOrderUseCase)
    private readonly findOrder: Pick<FindCustomerOrderUseCase, 'execute'>,
    @Inject(ReadRefundableUseCase)
    private readonly readRefundable: Pick<ReadRefundableUseCase, 'execute'>,
  ) {}

  async execute(userId: string, orderId: string): Promise<CancellationQuote> {
    const order = await this.findOrder.execute(userId, orderId);
    if (!canCancelWithRefund(order, 'customer')) {
      throw new AppError(ErrorCode.CANCEL_NOT_ALLOWED);
    }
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
