import { Inject, Injectable } from '@nestjs/common';
import { runAfterCommit } from '@infra/database/run-after-commit';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';
import { DispatchShipmentUseCase } from './dispatch-shipment.use-case';

/**
 * Re-runs the dispatch of an order's active shipment that was never dispatched
 * (`dispatchedAt` null), after the caller's commit (contract kitchens.md §6: the
 * kitchen's request-courier). Nothing without an active shipment or once dispatched.
 */
@Injectable()
export class RedispatchOrderShipmentUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY)
    private readonly shipments: Pick<ShipmentRepository, 'activeOfOrder'>,
    @Inject(DispatchShipmentUseCase)
    private readonly dispatch: Pick<DispatchShipmentUseCase, 'execute'>,
  ) {}

  async execute(orderId: string): Promise<void> {
    const shipment = await this.shipments.activeOfOrder(orderId);
    if (shipment === null || shipment.dispatchedAt !== null) return;
    runAfterCommit(() => this.dispatch.execute(shipment.id));
  }
}
