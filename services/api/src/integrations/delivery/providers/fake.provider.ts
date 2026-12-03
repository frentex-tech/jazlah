import type { DeliveryProvider } from '../delivery.port';
import { invalidDeliveryWebhook } from '../delivery.errors';
import type {
  CreateDeliveryShipment,
  CreatedDeliveryShipment,
  DeliveryStatus,
  DeliveryWebhookEvent,
} from '../delivery.types';

/** Deterministic test double, available only through testing.ts. */
export class FakeDeliveryProvider implements DeliveryProvider {
  readonly creates: CreateDeliveryShipment[] = [];
  readonly cancellations: string[] = [];
  readonly statusQueries: string[] = [];
  readonly statuses = new Map<string, DeliveryStatus>();
  failure: Error | undefined;
  webhook: DeliveryWebhookEvent | null = null;

  constructor(readonly name = 'fake') {}

  createShipment(
    input: CreateDeliveryShipment,
  ): Promise<CreatedDeliveryShipment> {
    this.creates.push(input);
    if (this.failure !== undefined) return Promise.reject(this.failure);
    if (!this.statuses.has(input.shipmentId)) {
      this.statuses.set(input.shipmentId, 'created');
    }
    return Promise.resolve({ externalId: `${this.name}:${input.shipmentId}` });
  }

  cancelShipment(shipmentId: string): Promise<void> {
    this.cancellations.push(shipmentId);
    if (this.failure !== undefined) return Promise.reject(this.failure);
    this.statuses.set(shipmentId, 'cancelled');
    return Promise.resolve();
  }

  getStatus(shipmentId: string): Promise<DeliveryStatus | null> {
    this.statusQueries.push(shipmentId);
    return Promise.resolve(this.statuses.get(shipmentId) ?? null);
  }

  verifyWebhook(): boolean {
    return this.webhook !== null;
  }

  parseWebhook(): DeliveryWebhookEvent {
    if (this.webhook === null) throw invalidDeliveryWebhook();
    return this.webhook;
  }
}
