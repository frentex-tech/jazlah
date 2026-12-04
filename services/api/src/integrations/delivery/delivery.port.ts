import type {
  CreateDeliveryShipment,
  CreatedDeliveryShipment,
  DeliveryStatus,
  DeliveryWebhookEvent,
  DeliveryWebhookHeaders,
} from './delivery.types';

export const DELIVERY_PROVIDERS = Symbol('DELIVERY_PROVIDERS');

/** No failover: later operations resolve the provider saved on the shipment. */
export interface DeliveryProvider {
  readonly name: string;
  createShipment(
    input: CreateDeliveryShipment,
  ): Promise<CreatedDeliveryShipment>;
  cancelShipment(shipmentId: string, externalId: string | null): Promise<void>;
  getStatus(
    shipmentId: string,
    externalId: string | null,
  ): Promise<DeliveryStatus | null>;
  verifyWebhook(headers: DeliveryWebhookHeaders, rawBody: Buffer): boolean;
  parseWebhook(rawBody: Buffer): DeliveryWebhookEvent;
}
