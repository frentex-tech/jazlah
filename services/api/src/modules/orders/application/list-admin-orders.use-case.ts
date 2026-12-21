import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { OrderListFilter } from '../domain/order-list-filter.type';
import type { OrderSummary } from '../domain/order-summary.type';
import {
  ORDER_CANCELLATIONS,
  type OrderCancellations,
} from '../domain/ports/order-cancellations.port';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';

/**
 * One page of every order, newest first, narrowed by the admin's filters (`vendorId`
 * included). `refundPending`: only returned or cancelled orders with something still
 * refundable (ADM-DSH-2), as `refundableHalalas` of their detail.
 */
@Injectable()
export class ListAdminOrdersUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'list' | 'refundCandidates'>,
    @Inject(ORDER_CANCELLATIONS)
    private readonly cancellations: Pick<
      OrderCancellations,
      'refundPendingAmong'
    >,
  ) {}

  async execute(
    filter: Omit<OrderListFilter, 'userId' | 'scope' | 'ids'>,
    page: PageRequest,
    refundPending = false,
  ): Promise<Page<OrderSummary>> {
    if (!refundPending) return this.orders.list(filter, page);
    const ids = await this.cancellations.refundPendingAmong(
      await this.orders.refundCandidates(filter),
    );
    return this.orders.list({ ...filter, ids }, page);
  }
}
