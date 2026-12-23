import type { Order } from '@modules/orders';

/** A partial order, as the cooking use cases read it: one cooked line of `dish-1` × 2 (none with `cooked: false`), delivered on 2026-12-24 from 16:00. */
export function cookingTestOrder(
  overrides: Partial<Order> & { cooked?: boolean } = {},
): Order {
  const { cooked = true, ...rest } = overrides;
  const order = {
    id: 'order-1',
    number: 'JZ-261224-0001',
    status: 'confirmed',
    vendorId: 'vendor-1',
    orderType: 'cooked',
    fulfilmentDate: '2026-12-24',
    window: { start: '16:00', end: '18:00' },
    address: { location: { latitude: 24.7, longitude: 46.7 } },
    items: [
      {
        id: 'item-1',
        quantity: 2,
        notes: 'بدون بصل',
        names: {
          cook: cooked
            ? { id: 'dish-1', name: { ar: 'مندي', en: 'Mandi' } }
            : null,
        },
      },
    ],
    history: [],
    ...rest,
  };
  // A unit test's partial double: only the fields cooking reads.
  return order as Order;
}
