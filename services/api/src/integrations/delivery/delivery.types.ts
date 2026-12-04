/** Provider-neutral delivery status; local operations use the same vocabulary. */
export type DeliveryStatus =
  | 'created'
  | 'assigned'
  | 'picked_up'
  | 'in_transit'
  | 'delivered'
  | 'failed'
  | 'cancelled'
  | 'returned';

export type DeliveryPickupPoint = Readonly<{
  kind: 'vendor' | 'kitchen';
  id: string;
  name: string;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  address: string | null;
}>;

export type DeliveryAddress = Readonly<{
  name: string;
  phone: string;
  latitude: number;
  longitude: number;
  city: string | null;
  district: string | null;
  street: string | null;
  building: string | null;
  instructions: string | null;
}>;

/** shipmentId is the stable idempotency key, including recovery after a timeout. */
export type CreateDeliveryShipment = Readonly<{
  shipmentId: string;
  orderId: string;
  pickupPoint: DeliveryPickupPoint;
  deliveryAddress: DeliveryAddress;
  codAmountHalalas: number;
}>;

export type CreatedDeliveryShipment = Readonly<{ externalId: string | null }>;

export type DeliveryWebhookHeaders = Readonly<
  Record<string, string | readonly string[] | undefined>
>;

/** A verified external fact, normalized inside the provider. */
export type DeliveryWebhookEvent = Readonly<{
  eventId: string;
  shipmentId: string;
  externalId: string | null;
  status: DeliveryStatus;
}>;
