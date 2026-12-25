import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { OrderPlacedEvent } from '../domain/events/order-placed.event';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import type { NewOrder } from '../domain/new-order.type';
import { CreateOrderUseCase } from './create-order.use-case';

const REQUEST: NewOrder = {
  userId: 'user-1',
  customer: { name: 'Abdullah', phone: '+966500000001' },
  vendorId: 'vendor-1',
  vendor: {
    name: { ar: 'م', en: 'S' },
    phone: null,
    location: null,
    city: null,
    logoUrl: null,
  },
  commissionBasisPoints: 1250,
  orderType: 'ready_meat',
  lines: [
    {
      productId: 'p1',
      sizeId: 's1',
      quantity: 2,
      unitPrice: Money.of(97_000),
      packaging: 'vacuum',
      notes: null,
      cookDishId: null,
      imageUrl: null,
      names: {
        name: { ar: 'نعيمي', en: 'Naimi' },
        size: { id: 's1', approxWeightGrams: 8000, tag: null },
        cutting: null,
        exclusions: [],
        cook: null,
        dish: null,
      },
    },
  ],
  fulfilment: 'pickup',
  fulfilmentDate: '2026-11-28',
  window: null,
  adhaSlotId: null,
  savedAddressId: null,
  address: null,
  pickupPoint: {
    name: { ar: 'م', en: 'S' },
    address: null,
    location: null,
    phone: null,
    hours: null,
  },
  deliveryFee: Money.zero(),
  discount: Money.zero(),
  pointsDiscount: Money.zero(),
  couponCode: null,
  paymentMethod: 'cod',
  notes: null,
  carcasses: 0,
};

function build(now: string) {
  const orders = new InMemoryOrderRepository();
  const published: unknown[] = [];
  const useCase = new CreateOrderUseCase(
    orders,
    new FixedClock(new Date(now)),
    { run: <T>(work: () => Promise<T>) => work() },
    { publish: (_class, event) => void published.push(event) },
    {
      termsOf: (slotId: string, hours: number | null) =>
        Promise.resolve(
          slotId === 'gone'
            ? null
            : {
                slotId,
                slotStart: '07:00',
                slotEnd: '11:00',
                cancelUntil: new Date('2027-05-14T04:00:00Z'),
                cancelHoursBefore: hours ?? 48,
              },
        ),
    },
  );
  return { orders, published, useCase };
}

describe('CreateOrderUseCase', () => {
  it('makes the order with its number, money, first status and first history row', async () => {
    const { useCase, published } = build('2026-11-26T10:00:00Z');

    const order = await useCase.execute(REQUEST);

    expect(order.number).toBe('JZ-261126-0001');
    expect(order.status).toBe('new');
    expect(order.total.halalas).toBe(194_000);
    expect(order.history).toEqual([
      {
        from: null,
        to: 'new',
        actorType: 'customer',
        actorId: 'user-1',
        note: null,
        at: new Date('2026-11-26T10:00:00Z'),
      },
    ]);
    expect(published).toEqual([
      new OrderPlacedEvent(order.id, 'vendor-1', 'user-1'),
    ]);
  });

  it('numbers by the Riyadh day: 22:30 UTC is already the next day in Riyadh', async () => {
    const { useCase } = build('2026-11-26T22:30:00Z');

    expect((await useCase.execute(REQUEST)).number).toBe('JZ-261127-0001');
  });

  it('counts up through the day', async () => {
    const { useCase } = build('2026-11-26T10:00:00Z');

    await useCase.execute(REQUEST);

    expect((await useCase.execute(REQUEST)).number).toBe('JZ-261126-0002');
  });

  it('refuses an order without lines', async () => {
    const { useCase, orders } = build('2026-11-26T10:00:00Z');

    await expect(useCase.execute({ ...REQUEST, lines: [] })).rejects.toThrow(
      RangeError,
    );
    expect(orders.saved).toEqual([]);
  });

  it('gives an online order the standard payment window', async () => {
    const { useCase } = build('2026-11-26T10:00:00Z');

    const order = await useCase.execute({ ...REQUEST, paymentMethod: 'card' });

    expect(order.status).toBe('pending_payment');
    expect(order.expiresAt).toEqual(new Date('2026-11-26T10:15:00Z'));
    expect(order.serviceFee.halalas).toBe(0);
    expect(order.occasionRequestId).toBeNull();
  });

  it('stores no payment deadline with paymentWindow none (an occasion order), and keeps its service fee', async () => {
    const { useCase } = build('2026-11-26T10:00:00Z');

    const order = await useCase.execute({
      ...REQUEST,
      paymentMethod: 'card',
      paymentWindow: 'none',
      serviceFee: Money.of(4_000),
      occasionRequestId: 'occasion-1',
    });

    expect(order.status).toBe('pending_payment');
    expect(order.expiresAt).toBeNull();
    expect(order.total.halalas).toBe(198_000);
    expect(order.serviceFee.halalas).toBe(4_000);
    expect(order.occasionRequestId).toBe('occasion-1');
  });

  it('fixes the season’s cancel hours on an Adha order, and none on any other (QA ADH-F4)', async () => {
    const { useCase } = build('2026-11-26T10:00:00Z');

    const adha = await useCase.execute({ ...REQUEST, adhaSlotId: 'slot-1' });
    const plain = await useCase.execute(REQUEST);

    expect(adha.adhaCancelHoursBefore).toBe(48);
    expect(plain.adhaCancelHoursBefore).toBeNull();
    await expect(
      useCase.execute({ ...REQUEST, adhaSlotId: 'gone' }),
    ).rejects.toMatchObject({ code: 'ADHA_SLOT_REQUIRED' });
  });
});
