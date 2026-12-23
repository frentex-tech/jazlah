import { Inject, Injectable } from '@nestjs/common';
import { ReadOrderAdhaTermsUseCase } from './read-order-adha-terms.use-case';
import type { Order } from '../domain/order.type';
import type { OrderAdhaTerms } from '../domain/order-adha-terms.type';
import type { OrderRefund } from '../domain/order-refund.type';
import type { OrderRefundable } from '../domain/order-refundable.type';
import {
  ORDER_CANCELLATIONS,
  type OrderCancellations,
} from '../domain/ports/order-cancellations.port';

/**
 * An order detail's `canCancel` for this actor, `refunds` and what is still refundable
 * (`ORDER_CANCELLATIONS`), and an Eid al-Adha order's slot and cancel deadline (`adha`).
 */
@Injectable()
export class ReadOrderCancellationUseCase {
  constructor(
    @Inject(ORDER_CANCELLATIONS)
    private readonly cancellations: OrderCancellations,
    @Inject(ReadOrderAdhaTermsUseCase)
    private readonly adhaTerms: Pick<ReadOrderAdhaTermsUseCase, 'execute'>,
  ) {}

  async execute(
    order: Order,
    actor: 'customer' | 'admin',
  ): Promise<{
    canCancel: boolean;
    refunds: OrderRefund[];
    refundable: OrderRefundable;
    adha: OrderAdhaTerms | null;
  }> {
    const [canCancel, refunds, refundable, adha] = await Promise.all([
      this.cancellations.canCancel(order, actor),
      this.cancellations.refundsOf(order.id),
      this.cancellations.refundableOf(order),
      this.adhaTerms.execute(order),
    ]);
    return { canCancel, refunds, refundable, adha };
  }
}
