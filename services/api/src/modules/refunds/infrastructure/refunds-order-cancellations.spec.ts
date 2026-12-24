import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { Order, OrderAdhaTerms } from '@modules/orders';
import type { FeatureFlagsService } from '@modules/settings';
import { RefundsOrderCancellations } from './refunds-order-cancellations';

describe('RefundsOrderCancellations.canCancel', () => {
  const now = new Date('2027-05-14T04:00:00.000Z');
  const terms: OrderAdhaTerms = {
    slotId: 'slot-1',
    slotStart: '07:00',
    slotEnd: '11:00',
    cancelHoursBefore: 48,
    cancelUntil: now,
  };
  function cancellations(cancelUntil: Date, enabled = true) {
    return new RefundsOrderCancellations(
      { execute: () => Promise.resolve([]) },
      {
        isEnabled: () => Promise.resolve(enabled),
      } as unknown as FeatureFlagsService,
      {
        execute: () =>
          Promise.resolve({
            total: Money.zero(),
            card: Money.zero(),
            cardPaymentId: null,
          }),
      },
      {
        execute: (order) =>
          Promise.resolve(
            order.adhaSlotId === null ? null : { ...terms, cancelUntil },
          ),
      },
      new FixedClock(now),
    );
  }
  const adhaOrder = {
    status: 'confirmed',
    fulfilment: 'delivery',
    adhaSlotId: 'slot-1',
  } as Order;

  it('lets a customer cancel an Adha order up to cancelUntil, not after', async () => {
    expect(await cancellations(now).canCancel(adhaOrder, 'customer')).toBe(
      true,
    );
    expect(
      await cancellations(new Date(now.getTime() - 1)).canCancel(
        adhaOrder,
        'customer',
      ),
    ).toBe(false);
  });

  it('leaves admins and other orders unbound by it', async () => {
    const closed = cancellations(new Date(now.getTime() - 1));
    expect(await closed.canCancel(adhaOrder, 'admin')).toBe(true);
    expect(
      await closed.canCancel({ ...adhaOrder, adhaSlotId: null }, 'customer'),
    ).toBe(true);
  });

  it('stays false while the status or the flag refuses', async () => {
    expect(
      await cancellations(now).canCancel(
        { ...adhaOrder, status: 'preparing' },
        'customer',
      ),
    ).toBe(false);
    expect(
      await cancellations(now, false).canCancel(adhaOrder, 'customer'),
    ).toBe(false);
  });
});
