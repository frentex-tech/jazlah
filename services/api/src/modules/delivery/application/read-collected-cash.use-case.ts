import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';

/** The cash couriers collected for an order (exported for refunds: what a COD order paid). Reads only. */
@Injectable()
export class ReadCollectedCashUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY)
    private readonly shipments: Pick<ShipmentRepository, 'collectedOf'>,
  ) {}

  async execute(orderId: string): Promise<Money> {
    return Money.of(await this.shipments.collectedOf(orderId));
  }
}
