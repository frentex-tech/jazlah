import { StartPreparingOrderUseCase } from './start-preparing-order.use-case';
import { vendorOperationTestKit } from './vendor-operation-test-kit.fake';
const VENDOR = { type: 'vendor', id: 'staff', vendorId: 'vendor-1' } as const;
describe('StartPreparingOrderUseCase', () => {
  it('prepares a confirmed order and saves slaughter time through the real transition', async () => {
    const kit = await vendorOperationTestKit({
      status: 'confirmed',
      carcasses: 1,
    });
    const useCase = new StartPreparingOrderUseCase(
      kit.transactions,
      kit.scope,
      kit.transition,
    );
    const time = new Date('2026-12-03T09:30:00Z');
    expect(await useCase.execute(kit.order.id, VENDOR, time)).toMatchObject({
      status: 'preparing',
      slaughteredAt: time,
    });
    expect(kit.orders.saved[0].history.at(-1)).toMatchObject({
      from: 'confirmed',
      to: 'preparing',
    });
    expect(kit.published).toHaveLength(1);
  });
  it('permits ready meat without slaughter proof but rejects missing carcass time atomically', async () => {
    const meat = await vendorOperationTestKit({ status: 'confirmed' });
    expect(
      (
        await new StartPreparingOrderUseCase(
          meat.transactions,
          meat.scope,
          meat.transition,
        ).execute(meat.order.id, VENDOR)
      ).status,
    ).toBe('preparing');
    const carcass = await vendorOperationTestKit({
      status: 'confirmed',
      carcasses: 1,
    });
    await expect(
      new StartPreparingOrderUseCase(
        carcass.transactions,
        carcass.scope,
        carcass.transition,
      ).execute(carcass.order.id, VENDOR),
    ).rejects.toMatchObject({ code: 'SLAUGHTER_TIME_REQUIRED' });
    expect(carcass.orders.saved[0]).toEqual(carcass.order);
    expect(carcass.published).toEqual([]);
  });
  it.each(['new', 'pending_payment', 'ready', 'delivered'] as const)(
    'rejects preparation from %s',
    async (status) => {
      const kit = await vendorOperationTestKit({ status });
      await expect(
        new StartPreparingOrderUseCase(
          kit.transactions,
          kit.scope,
          kit.transition,
        ).execute(kit.order.id, VENDOR),
      ).rejects.toMatchObject({ code: 'ORDER_TRANSITION_NOT_ALLOWED' });
      expect(kit.published).toEqual([]);
    },
  );
  it('does not prepare another vendor order', async () => {
    const kit = await vendorOperationTestKit({ status: 'confirmed' });
    await expect(
      new StartPreparingOrderUseCase(
        kit.transactions,
        kit.scope,
        kit.transition,
      ).execute(kit.order.id, { ...VENDOR, vendorId: 'other' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
