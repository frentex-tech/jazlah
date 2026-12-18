import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { ExportOrdersUseCase } from './export-orders.use-case';

describe('ExportOrdersUseCase', () => {
  async function setUp() {
    const orders = new InMemoryOrderRepository();
    // Riyadh is UTC+3: 2026-12-01 starts at 2026-11-30T21:00Z.
    await placeTestOrder(orders, {
      number: 'JZ-BEFORE',
      at: new Date('2026-11-30T20:59:59.999Z'),
    });
    await placeTestOrder(orders, {
      number: 'JZ-FIRST',
      at: new Date('2026-11-30T21:00:00.000Z'),
    });
    await placeTestOrder(orders, {
      number: 'JZ-LAST',
      status: 'delivered',
      vendorId: 'vendor-2',
      at: new Date('2026-12-02T20:59:59.999Z'),
    });
    await placeTestOrder(orders, {
      number: 'JZ-AFTER',
      at: new Date('2026-12-02T21:00:00.000Z'),
    });
    return new ExportOrdersUseCase(orders);
  }

  it('exports the orders placed on the Riyadh days, both included, oldest first', async () => {
    const orders = await (
      await setUp()
    ).execute({ from: '2026-12-01', to: '2026-12-02' });

    expect(orders.map((order) => order.number)).toEqual([
      'JZ-FIRST',
      'JZ-LAST',
    ]);
  });

  it('narrows by status and store', async () => {
    const useCase = await setUp();
    const range = { from: '2026-12-01', to: '2026-12-02' };

    expect(
      (await useCase.execute({ ...range, status: 'delivered' })).map(
        (order) => order.number,
      ),
    ).toEqual(['JZ-LAST']);
    expect(
      (await useCase.execute({ ...range, vendorId: 'vendor-1' })).map(
        (order) => order.number,
      ),
    ).toEqual(['JZ-FIRST']);
  });
});
