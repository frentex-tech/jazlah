/** Kept independently of mutable vendor/customer addresses. */
export type ShipmentSnapshots = Readonly<{
  pickupPoint: {
    kind: 'vendor' | 'kitchen';
    id: string;
    name: string;
    phone: string | null;
    latitude: number | null;
    longitude: number | null;
    address: string | null;
  };
  deliveryAddress: {
    name: string;
    phone: string;
    latitude: number;
    longitude: number;
    city: string | null;
    district: string | null;
    street: string | null;
    building: string | null;
    instructions: string | null;
  };
}>;
