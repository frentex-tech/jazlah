import { MarkOrderReadyUseCase } from './mark-order-ready.use-case';
import { vendorOperationTestKit } from './vendor-operation-test-kit.fake';
const VENDOR = { type: 'vendor', id: 'staff', vendorId: 'vendor-1' } as const;
describe('MarkOrderReadyUseCase', () => {
  it('moves preparing to ready through the real transition path', async () => {
    const kit = await vendorOperationTestKit({ status: 'preparing' });
    const useCase = new MarkOrderReadyUseCase(
      kit.transactions,
      kit.scope,
      kit.transition,
    );
    expect((await useCase.execute(kit.order.id, VENDOR)).status).toBe('ready');
    expect(kit.orders.saved[0].history.at(-1)).toMatchObject({
      from: 'preparing',
      to: 'ready',
    });
    expect(kit.published).toHaveLength(1);
    await expect(useCase.execute(kit.order.id, VENDOR)).rejects.toMatchObject({
      code: 'ORDER_TRANSITION_NOT_ALLOWED',
    });
    expect(kit.published).toHaveLength(1);
  });
  it.each(['new', 'pending_payment', 'confirmed', 'delivered'] as const)(
    'rejects readiness from %s',
    async (status) => {
      const kit = await vendorOperationTestKit({ status });
      await expect(
        new MarkOrderReadyUseCase(
          kit.transactions,
          kit.scope,
          kit.transition,
        ).execute(kit.order.id, VENDOR),
      ).rejects.toMatchObject({ code: 'ORDER_TRANSITION_NOT_ALLOWED' });
      expect(kit.published).toEqual([]);
    },
  );
  it('hides another vendor order and permits platform admin readiness', async () => {
    const kit = await vendorOperationTestKit({ status: 'preparing' });
    await expect(
      new MarkOrderReadyUseCase(
        kit.transactions,
        kit.scope,
        kit.transition,
      ).execute(kit.order.id, { ...VENDOR, vendorId: 'other' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const platform = await vendorOperationTestKit({
      status: 'preparing',
      vendorId: 'platform-1',
    });
    expect(
      (
        await new MarkOrderReadyUseCase(
          platform.transactions,
          platform.scope,
          platform.transition,
        ).execute(platform.order.id, { type: 'admin', id: 'admin' })
      ).status,
    ).toBe('ready');
    expect(platform.audit.rows).toHaveLength(1);
  });
});
