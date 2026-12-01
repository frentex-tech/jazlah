import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { OrderSummary } from '../domain/order-summary.type';
import { ExpireOrderUseCase } from './expire-order.use-case';

@Injectable()
export class ExpireOrderPageUseCase {
  constructor(private readonly expiry: ExpireOrderUseCase) {}

  async execute(page: Page<OrderSummary>): Promise<Page<OrderSummary>> {
    const items: OrderSummary[] = [];
    for (const item of page.items) {
      const order =
        item.status === 'pending_payment'
          ? await this.expiry.execute(item.id)
          : null;
      items.push(order === null ? item : { ...item, status: order.status });
    }
    return { ...page, items };
  }
}
