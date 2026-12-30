import { Money } from '@common/money/money';
import type {
  CreateOrderUseCase,
  NewOrder,
  SetOrderCashPartUseCase,
  TransitionOrderUseCase,
} from '@modules/orders';
import type { CancelOrderUseCase } from '@modules/refunds';
import type { SchedulingService } from '@modules/scheduling';
import type { PlatformVendorIdentity, VendorDirectory } from '@modules/vendors';
import { occasionTestKit } from '../application/occasion-test-kit.fake';
import { FixedOccasionCustomers } from '../domain/fakes/fixed-occasion-customers.fake';
import { OrdersOccasionOrderDesk } from './orders-occasion-order-desk';

/** The desk with its order created at `total` (partial doubles of the other modules). */
function deskCreatingAt(total: number) {
  const placed: NewOrder[] = [];
  const createOrder = {
    execute: (order: NewOrder) => {
      placed.push(order);
      return Promise.resolve({ id: 'order-1', total: Money.of(total) });
    },
  } as unknown as CreateOrderUseCase;
  const desk = new OrdersOccasionOrderDesk(
    createOrder,
    {} as SetOrderCashPartUseCase,
    {} as TransitionOrderUseCase,
    {} as CancelOrderUseCase,
    {
      platformVendorId: () => Promise.resolve('vendor-1'),
    } as unknown as PlatformVendorIdentity,
    {
      storeOf: () =>
        Promise.resolve({
          name: { ar: 'جزلة', en: 'Jazla' },
          contactPhone: null,
          location: null,
          city: null,
          logoUrl: null,
        }),
      commissionBasisPointsOf: () => Promise.resolve(0),
    } as unknown as VendorDirectory,
    {
      pickupTerms: () =>
        Promise.resolve({ point: { name: { ar: 'جزلة', en: 'Jazla' } } }),
    } as unknown as SchedulingService,
    new FixedOccasionCustomers(),
  );
  return { desk, placed };
}

describe('OrdersOccasionOrderDesk.place', () => {
  it('places Ex A’s order at its quote of 302,500, carrying the request', async () => {
    const request = await occasionTestKit().seed();
    const { desk, placed } = deskCreatingAt(302_500);
    expect(await desk.place(request, 'mada', null)).toBe('order-1');
    expect(placed[0]).toMatchObject({
      orderType: 'occasion',
      occasionRequestId: request.id,
      paymentMethod: 'mada',
      carcasses: 2,
      fulfilment: 'delivery',
      window: { start: '12:00', end: '14:00' },
    });
  });

  it('places a pickup order with no window and no address, as orders_fulfilment_check wants', async () => {
    const request = await occasionTestKit().seed({
      fulfilment: 'pickup',
      address: null,
      savedAddressId: null,
    });
    const { desk, placed } = deskCreatingAt(302_500);
    await desk.place(request, 'mada', null);
    expect(placed[0]).toMatchObject({
      fulfilment: 'pickup',
      window: null,
      address: null,
      pickupPoint: { name: { ar: 'جزلة', en: 'Jazla' } },
    });
  });

  it('carries a linked animal, netting its deposit and credit once (animals.md §4.4)', async () => {
    const request = await occasionTestKit().seed();
    const { desk, placed } = deskCreatingAt(302_500 - 55_000);
    await desk.place(request, 'mada', {
      id: 'animal-1',
      number: 'AN-000001',
      product: { id: 'p', name: { ar: 'نعيمي', en: 'Naimi' }, imageUrl: null },
      size: {
        id: 's',
        name: { ar: 'جذع', en: 'Jadha' },
        approxWeightGrams: 12_000,
        tag: null,
      },
      tagNumber: 'SA-1',
      agreedPrice: Money.of(150_000),
      deposit: Money.of(50_000),
      visitFeeCredit: Money.of(5_000),
    });
    expect(placed[0]).toMatchObject({
      reservedAnimalId: 'animal-1',
      deposit: Money.of(50_000),
      visitFeeCredit: Money.of(5_000),
    });
  });

  it('refuses INTERNAL_ERROR when the order would total one halala off the quote', async () => {
    const request = await occasionTestKit().seed();
    await expect(
      deskCreatingAt(302_501).desk.place(request, 'mada', null),
    ).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
  });
});
