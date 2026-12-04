import type { SHIPMENT_STATUSES } from './shipment-statuses.constants';
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];
