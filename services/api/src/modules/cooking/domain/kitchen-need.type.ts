import type { GeoPoint } from './geo-point.type';

/** What a job asks of a kitchen (contract kitchens.md §3.1): the zone and point of the delivery address, its dishes and its quantity. */
export type KitchenNeed = Readonly<{
  /** The delivery address's coverage zone; null outside every zone (no kitchen serves it). */
  zoneId: string | null;
  point: GeoPoint | null;
  dishIds: readonly string[];
  quantity: number;
}>;
