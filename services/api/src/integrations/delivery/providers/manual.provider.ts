import { invalidDeliveryWebhook } from '../delivery.errors';
import type { DeliveryProvider } from '../delivery.port';
import type {
  CreatedDeliveryShipment,
  DeliveryStatus,
  DeliveryWebhookEvent,
} from '../delivery.types';

/** Manual dispatch has no external state: authenticated operations own the database. */
export class ManualDeliveryProvider implements DeliveryProvider {
  readonly name = 'manual';

  createShipment(): Promise<CreatedDeliveryShipment> {
    return Promise.resolve({ externalId: null });
  }

  cancelShipment(): Promise<void> {
    return Promise.resolve();
  }

  getStatus(): Promise<DeliveryStatus | null> {
    return Promise.resolve(null);
  }

  verifyWebhook(): boolean {
    return false;
  }

  parseWebhook(): DeliveryWebhookEvent {
    throw invalidDeliveryWebhook();
  }
}
