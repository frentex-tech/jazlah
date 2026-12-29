import { Inject, Injectable } from '@nestjs/common';
import { FindOrderUseCase } from '@modules/orders';
import type { ReservedAnimalOrder } from '../domain/reserved-animal-order.type';
import type { ReservedAnimalOrders } from '../domain/ports/reserved-animal-orders.port';

/**
 * `ReservedAnimalOrders` on orders' `FindOrderUseCase`, one read per order. shortcut: one
 * query per scheduled animal on a page (at most 50); add a batch read to orders if pages
 * of scheduled animals get slow.
 */
@Injectable()
export class OrdersReservedAnimalOrders implements ReservedAnimalOrders {
  constructor(
    @Inject(FindOrderUseCase)
    private readonly orders: Pick<FindOrderUseCase, 'execute'>,
  ) {}

  async ordersOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalOrder>> {
    const orders = await Promise.all(
      [...new Set(ids)].map((id) => this.orders.execute(id)),
    );
    return new Map(
      orders.map((order) => [
        order.id,
        {
          id: order.id,
          number: order.number,
          status: order.status,
          fulfilmentDate: order.fulfilmentDate,
          expiresAt:
            order.status === 'pending_payment' ? order.expiresAt : null,
        },
      ]),
    );
  }
}
