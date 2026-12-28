import { Money } from '@common/money/money';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import { OutboxAnimalNotices } from './outbox-animal-notices';

const now = new Date('2026-12-28T09:00:00.000Z');

function animal(deposit: number): ReservedAnimal {
  return {
    ...ReservedAnimalStateMachine.register(
      {
        bookingId: 'booking-1',
        vendorId: 'vendor-1',
        userId: 'user-1',
        productId: 'product-1',
        sizeId: 'size-1',
        tagNumber: 'SA-4471',
        weightKg: null,
        ageMonths: null,
        photoMediaId: null,
        agreedPrice: Money.of(210_000),
        deposit: Money.of(deposit),
        bookingFeeCredit: Money.zero(),
        depositPayHours: 48,
      },
      now,
    ),
    id: 'animal-1',
    number: 1,
    updatedAt: now,
  };
}

function setUp(visits = true) {
  const written: { key: string; payload: Readonly<Record<string, string>> }[] =
    [];
  const notices = new OutboxAnimalNotices(
    {
      write: (key, _topic, payload) => {
        written.push({ key, payload });
        return Promise.resolve();
      },
    },
    { isEnabled: () => Promise.resolve(visits) },
    {
      vendorsOf: () =>
        Promise.resolve(
          new Map([
            [
              'vendor-1',
              {
                id: 'vendor-1',
                name: { ar: 'مزرعة الخير', en: 'Al Khair Farm' },
                isPlatform: false,
              },
            ],
          ]),
        ),
    },
  );
  return { notices, written };
}

describe('OutboxAnimalNotices', () => {
  it('writes the registration with the pay window, or the no-deposit copy', async () => {
    const { notices, written } = setUp();
    await notices.registered(animal(50_000));
    await notices.registered({ ...animal(0), id: 'animal-2' });
    expect(written).toEqual([
      {
        key: 'animal_registered:animal-1',
        payload: {
          userId: 'user-1',
          reservedAnimalId: 'animal-1',
          kind: 'animal_registered',
          tag: 'SA-4471',
          vendorAr: 'مزرعة الخير',
          vendorEn: 'Al Khair Farm',
          hours: '48',
        },
      },
      {
        key: 'animal_registered:animal-2',
        payload: {
          userId: 'user-1',
          reservedAnimalId: 'animal-2',
          kind: 'animal_registered',
          tag: 'SA-4471',
          vendorAr: 'مزرعة الخير',
          vendorEn: 'Al Khair Farm',
          variant: 'no_deposit',
        },
      },
    ]);
  });

  it('rounds the hours left up and adds the refund copy only for a paid deposit', async () => {
    const { notices, written } = setUp();
    await notices.depositDueSoon(
      animal(50_000),
      new Date('2026-12-30T03:30:00.000Z'),
    );
    const paid = ReservedAnimalStateMachine.depositCaptured(
      animal(50_000),
      'mada',
      now,
    );
    await notices.cancelledByVendor(
      ReservedAnimalStateMachine.cancelByVendor(paid, 'note', now),
    );
    await notices.cancelledByVendor({
      ...ReservedAnimalStateMachine.cancelByVendor(animal(50_000), 'note', now),
      id: 'animal-2',
    });
    expect(written.map((w) => [w.payload.hours, w.payload.variant])).toEqual([
      ['6', undefined],
      [undefined, 'refund'],
      [undefined, undefined],
    ]);
  });

  it('writes nothing while visits is off, nor to vendors', async () => {
    const { notices, written } = setUp(false);
    await notices.depositPaid(animal(50_000));
    await setUp().notices.cancelledByCustomer();
    expect(written).toEqual([]);
  });
});
