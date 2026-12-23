/** Where a cooking order's customer shipment is picked up: its kitchen (contract kitchens.md §6). */
export type OrderKitchenPickup = Readonly<{
  id: string;
  /** The kitchen's Arabic name. */
  name: string;
  phone: string | null;
  latitude: number;
  longitude: number;
  address: string;
}>;
