import { MarkOrderCollectedUseCase } from './mark-order-collected.use-case';
import { vendorOperationTestKit } from './vendor-operation-test-kit.fake';
const VENDOR = { type: 'vendor', id: 'staff', vendorId: 'vendor-1' } as const;
describe('MarkOrderCollectedUseCase', () => {
  it('collects only a ready pickup through order history and events', async () => {
    const kit = await vendorOperationTestKit({
      status: 'ready',
      fulfilment: 'pickup',
    });
    const useCase = new MarkOrderCollectedUseCase(
      kit.transactions,
      kit.scope,
      kit.transition,
    );
    expect((await useCase.execute(kit.order.id, VENDOR)).status).toBe(
      'collected',
    );
    expect(kit.orders.saved[0].history.at(-1)).toMatchObject({
      from: 'ready',
      to: 'collected',
    });
    expect(kit.published).toHaveLength(1);
    await expect(useCase.execute(kit.order.id, VENDOR)).rejects.toMatchObject({
      code: 'ORDER_TRANSITION_NOT_ALLOWED',
    });
  });
  it('rejects ready delivery and unready pickup without history writes', async () => {
    for (const options of [
      { status: 'ready', fulfilment: 'delivery' },
      { status: 'preparing', fulfilment: 'pickup' },
      { status: 'pending_payment', fulfilment: 'pickup' },
    ] as const) {
      const kit = await vendorOperationTestKit(options);
      await expect(
        new MarkOrderCollectedUseCase(
          kit.transactions,
          kit.scope,
          kit.transition,
        ).execute(kit.order.id, VENDOR),
      ).rejects.toMatchObject({ code: 'ORDER_TRANSITION_NOT_ALLOWED' });
      expect(kit.orders.saved[0]).toEqual(kit.order);
      expect(kit.published).toEqual([]);
    }
  });
  it('denies cross-vendor collection', async () => {
    const kit = await vendorOperationTestKit({ status: 'ready' });
    await expect(
      new MarkOrderCollectedUseCase(
        kit.transactions,
        kit.scope,
        kit.transition,
      ).execute(kit.order.id, { ...VENDOR, vendorId: 'other' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
