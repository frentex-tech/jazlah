import { Money } from '@common/money/money';
import { InMemoryOrderRefundTotals } from '../domain/fakes/in-memory-order-refund-totals.fake';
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
    const refunds = new InMemoryOrderRefundTotals();
    return {
      useCase: new ExportOrdersUseCase(orders, refunds),
      orders,
      refunds,
    };
  }

  it('exports the orders placed on the Riyadh days, both included, oldest first', async () => {
    const { useCase } = await setUp();
    const orders = await useCase.execute({
      from: '2026-12-01',
      to: '2026-12-02',
    });

    expect(orders.map((order) => order.number)).toEqual([
      'JZ-FIRST',
      'JZ-LAST',
    ]);
  });

  it('narrows by status and store', async () => {
    const { useCase } = await setUp();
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

  it('gives each order its money, what paid it, and its refunds with the wallet part given back (QA M-13, R-M-1)', async () => {
    const { useCase, orders, refunds } = await setUp();
    const first = (await orders.listOldestFirst({})).find(
      (order) => order.number === 'JZ-FIRST',
    )!;
    await orders.setWalletParts(
      first.id,
      Money.of(30_000),
      Money.of(5_000),
      Money.of(5_000),
    );
    refunds.refunded.set(first.id, 12_000);

    const [row, last] = await useCase.execute({
      from: '2026-12-01',
      to: '2026-12-02',
    });

    expect(row?.subtotal.halalas).toBe(97_000);
    expect(row?.vat.halalas).toBe(12_652);
    // A COD order (never waited for a card) was paid: all its wallet part paid, and the
    // 5,000 that came back is a refund beside the 12,000 refunded.
    expect(row?.walletPaid.halalas).toBe(30_000);
    expect(row?.cardOrCashPaid.halalas).toBe(0);
    expect(row?.walletGivenBack.halalas).toBe(5_000);
    expect(row?.refunded.halalas).toBe(17_000);
    expect(last?.refunded.halalas).toBe(0);
  });
});
