import { isOrderSlotReference } from './is-order-slot-reference';

describe('isOrderSlotReference', () => {
  it('names only the foreign key from an order to its slot', () => {
    expect(
      isOrderSlotReference({ constraint: 'orders_adha_slot_id_fkey' }),
    ).toBe(true);
    expect(
      isOrderSlotReference({ constraint: 'adha_slot_bookings_slot_id_fkey' }),
    ).toBe(false);
    expect(isOrderSlotReference({ fields: ['id'] })).toBe(false);
    expect(isOrderSlotReference(undefined)).toBe(false);
  });
});
