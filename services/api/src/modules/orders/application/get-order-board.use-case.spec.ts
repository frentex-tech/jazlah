import { ORDER_STATUSES } from '../domain/order-statuses.constants';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { GetOrderBoardUseCase } from './get-order-board.use-case';

const at = (minute: number) => new Date(Date.UTC(2026, 10, 26, 10, minute));

async function setUp() {
  const orders = new InMemoryOrderRepository();
  await placeTestOrder(orders, { number: 'JZ-2', at: at(2) });
  await placeTestOrder(orders, { number: 'JZ-1', at: at(1) });
  await placeTestOrder(orders, {
    number: 'JZ-3',
    status: 'confirmed',
    vendorId: 'vendor-2',
    at: at(3),
  });
  await placeTestOrder(orders, {
    number: 'JZ-OTHER-DAY',
    fulfilmentDate: '2026-11-29',
    at: at(4),
  });
  return new GetOrderBoardUseCase(orders);
}

const numbers = (
  board: Awaited<ReturnType<GetOrderBoardUseCase['execute']>>,
  status: string,
) =>
  board.columns
    .find((column) => column.status === status)
    ?.orders.map((order) => order.number);

describe('GetOrderBoardUseCase', () => {
  it('puts the day’s orders in a column per status, every status, oldest first', async () => {
    const board = await (await setUp()).execute('2026-11-28');

    expect(board.date).toBe('2026-11-28');
    expect(board.columns.map((column) => column.status)).toEqual([
      ...ORDER_STATUSES,
    ]);
    expect(numbers(board, 'new')).toEqual(['JZ-1', 'JZ-2']);
    expect(numbers(board, 'confirmed')).toEqual(['JZ-3']);
    expect(numbers(board, 'preparing')).toEqual([]);
  });

  it('narrows to one store', async () => {
    const board = await (await setUp()).execute('2026-11-28', 'vendor-2');

    expect(numbers(board, 'new')).toEqual([]);
    expect(numbers(board, 'confirmed')).toEqual(['JZ-3']);
  });
});
