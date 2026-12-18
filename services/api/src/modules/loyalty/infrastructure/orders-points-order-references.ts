import { Injectable } from '@nestjs/common';
import { GetOrderReferencesUseCase } from '@modules/orders';
import type { PointsOrderReference } from '../domain/points-order-reference.type';
import type { PointsOrderReferences } from '../domain/ports/points-order-references.port';

/** The orders the points history names, through the orders module's read-only stats. */
@Injectable()
export class OrdersPointsOrderReferences implements PointsOrderReferences {
  constructor(private readonly references: GetOrderReferencesUseCase) {}

  async find(
    orderIds: readonly string[],
  ): Promise<ReadonlyMap<string, PointsOrderReference>> {
    const found = await this.references.execute(orderIds);
    return new Map(
      [...found.values()].map((order) => [
        order.id,
        { number: order.number, amountHalalas: order.totalHalalas },
      ]),
    );
  }
}
