import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { ReadExpiredAdhaCarcassesUseCase } from './read-expired-adha-carcasses.use-case';

describe('ReadExpiredAdhaCarcassesUseCase', () => {
  const now = new Date('2027-05-10T09:00:00.000Z');

  it('sums the carcasses of the vendor’s unpaid Adha orders past their expiry, by slot', async () => {
    const orders = new InMemoryOrderRepository();
    const hold = async (
      number: string,
      changes: Partial<(typeof orders.saved)[number]>,
    ) => {
      const placed = await placeTestOrder(orders, {
        number,
        status: 'pending_payment',
        at: now,
      });
      const index = orders.saved.findIndex((order) => order.id === placed.id);
      orders.saved[index] = {
        ...placed,
        orderType: 'adha',
        adhaSlotId: 'slot-1',
        carcasses: 2,
        expiresAt: new Date('2027-05-10T08:00:00.000Z'),
        ...changes,
      };
    };
    await hold('1', {});
    await hold('2', { carcasses: 1 });
    await hold('3', { expiresAt: new Date('2027-05-10T10:00:00.000Z') });
    await hold('4', { status: 'confirmed' });
    await hold('5', { vendorId: 'vendor-2' });
    await hold('6', { adhaSlotId: 'slot-9' });

    const useCase = new ReadExpiredAdhaCarcassesUseCase(
      orders,
      new FixedClock(now),
    );

    expect(await useCase.execute('vendor-1', ['slot-1', 'slot-2'])).toEqual(
      new Map([['slot-1', 3]]),
    );
  });
});
