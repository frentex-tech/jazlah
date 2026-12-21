import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { ListAdminOrdersUseCase } from './list-admin-orders.use-case';

const ALL = { cursor: null, limit: 10 } as const;

async function setUp() {
  const orders = new InMemoryOrderRepository();
  const at = (minute: number) => new Date(Date.UTC(2026, 10, 26, 10, minute));
  await placeTestOrder(orders, { number: 'JZ-1', at: at(1) });
  await placeTestOrder(orders, {
    number: 'JZ-2',
    vendorId: 'vendor-2',
    userId: 'user-2',
    status: 'confirmed',
    at: at(2),
  });
  await placeTestOrder(orders, {
    number: 'JZ-3',
    vendorId: 'vendor-2',
    paymentMethod: 'mada',
    at: at(3),
  });
  return new ListAdminOrdersUseCase(orders, {
    refundPendingAmong: () => Promise.resolve([]),
  });
}

const numbersOf = (page: { items: readonly { number: string }[] }) =>
  page.items.map((order) => order.number);

describe('ListAdminOrdersUseCase', () => {
  it('lists every order of every store, newest first', async () => {
    expect(numbersOf(await (await setUp()).execute({}, ALL))).toEqual([
      'JZ-3',
      'JZ-2',
      'JZ-1',
    ]);
  });

  it('narrows by store, status and method', async () => {
    const useCase = await setUp();

    expect(
      numbersOf(await useCase.execute({ vendorId: 'vendor-2' }, ALL)),
    ).toEqual(['JZ-3', 'JZ-2']);
    expect(
      numbersOf(await useCase.execute({ status: 'confirmed' }, ALL)),
    ).toEqual(['JZ-2']);
    expect(
      numbersOf(
        await useCase.execute(
          { vendorId: 'vendor-2', paymentMethod: 'mada' },
          ALL,
        ),
      ),
    ).toEqual(['JZ-3']);
  });

  it('pages without a duplicate or a gap', async () => {
    const useCase = await setUp();

    const first = await useCase.execute({}, { cursor: null, limit: 2 });
    const second = await useCase.execute(
      {},
      { cursor: first.nextCursor, limit: 2 },
    );

    expect(numbersOf(first)).toEqual(['JZ-3', 'JZ-2']);
    expect(numbersOf(second)).toEqual(['JZ-1']);
    expect(second.nextCursor).toBeNull();
  });

  it('lists only returned or cancelled orders with something left to refund (ADM-DSH-2)', async () => {
    const orders = new InMemoryOrderRepository();
    const at = (minute: number) => new Date(Date.UTC(2026, 11, 21, 10, minute));
    for (const [number, status] of [
      ['JZ-1', 'cancelled'],
      ['JZ-2', 'returned'],
      ['JZ-3', 'cancelled'],
      ['JZ-4', 'delivered'],
      ['JZ-5', 'cancelled'],
    ] as const) {
      await placeTestOrder(orders, {
        number,
        status,
        at: at(orders.saved.length),
      });
    }
    // JZ-5 expired unpaid: never a candidate, whatever the refunds say.
    const expired = orders.saved[4];
    orders.saved[4] = {
      ...expired,
      history: [
        ...expired.history,
        {
          from: 'pending_payment',
          to: 'cancelled',
          actorType: 'system',
          actorId: null,
          note: null,
          at: at(9),
        },
      ],
    };
    const asked: string[][] = [];
    const pending = new Set(['JZ-1', 'JZ-2', 'JZ-4', 'JZ-5']);
    const useCase = new ListAdminOrdersUseCase(orders, {
      refundPendingAmong: (candidates) => {
        asked.push(candidates.map((order) => order.number));
        return Promise.resolve(
          candidates
            .filter((order) => pending.has(order.number))
            .map((order) => order.id),
        );
      },
    });

    expect(numbersOf(await useCase.execute({}, ALL, true))).toEqual([
      'JZ-2',
      'JZ-1',
    ]);
    expect(asked).toEqual([['JZ-1', 'JZ-2', 'JZ-3']]);
    expect(
      numbersOf(await useCase.execute({ status: 'returned' }, ALL, true)),
    ).toEqual(['JZ-2']);
    expect(numbersOf(await useCase.execute({}, ALL))).toHaveLength(5);
  });
});
