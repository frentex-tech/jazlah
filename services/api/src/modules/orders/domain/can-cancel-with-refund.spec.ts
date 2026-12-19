import { canCancelWithRefund } from './can-cancel-with-refund';
import {
  allowedOrderTransitions,
  orderTransitionRuleFor,
} from './order-state-machine';

describe('canCancelWithRefund', () => {
  it.each(['pending_payment', 'new', 'confirmed'] as const)(
    'lets a customer and an admin cancel %s',
    (status) => {
      expect(
        canCancelWithRefund({ status, fulfilment: 'pickup' }, 'customer'),
      ).toBe(true);
      expect(
        canCancelWithRefund({ status, fulfilment: 'pickup' }, 'admin'),
      ).toBe(true);
    },
  );

  it.each([
    'preparing',
    'ready',
    'picked_up',
    'out_for_delivery',
    'delivery_failed',
  ] as const)('lets only an admin cancel %s', (status) => {
    expect(
      canCancelWithRefund({ status, fulfilment: 'delivery' }, 'customer'),
    ).toBe(false);
    expect(
      canCancelWithRefund({ status, fulfilment: 'delivery' }, 'admin'),
    ).toBe(true);
  });

  it.each(['cancelled', 'delivered', 'collected', 'returned'] as const)(
    'lets nobody cancel %s',
    (status) => {
      expect(
        canCancelWithRefund({ status, fulfilment: 'delivery' }, 'admin'),
      ).toBe(false);
    },
  );

  it('keeps the refunding moves out of plain transitions and allowedTransitions', () => {
    expect(
      orderTransitionRuleFor('confirmed', 'cancelled', 'pickup', 'admin'),
    ).toBeNull();
    expect(
      allowedOrderTransitions('confirmed', 'pickup', 'admin'),
    ).not.toContain('cancelled');
    expect(allowedOrderTransitions('new', 'pickup', 'customer')).toEqual([]);
  });

  it('gives capacity back only before preparing', () => {
    expect(
      orderTransitionRuleFor(
        'confirmed',
        'cancelled',
        'pickup',
        'customer',
        true,
      )?.releaseCapacity,
    ).toBe(true);
    expect(
      orderTransitionRuleFor('preparing', 'cancelled', 'pickup', 'admin', true)
        ?.releaseCapacity,
    ).toBeUndefined();
  });
});
