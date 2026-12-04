import { AcceptVendorOrderUseCase } from './accept-vendor-order.use-case';
import { vendorOperationTestKit } from './vendor-operation-test-kit.fake';
const VENDOR = { type: 'vendor', id: 'staff', vendorId: 'vendor-1' } as const;
describe('AcceptVendorOrderUseCase', () => {
  it('accepts a COD order once through the real transition history/event path', async () => {
    const kit = await vendorOperationTestKit();
    const useCase = new AcceptVendorOrderUseCase(
      kit.transactions,
      kit.scope,
      kit.transition,
    );
    const order = await useCase.execute(kit.order.id, VENDOR);
    expect(order.status).toBe('confirmed');
    expect(order.history.map((row) => row.to)).toEqual(['new', 'confirmed']);
    expect(kit.published).toHaveLength(1);
    expect(kit.locks.every((row) => row.inTransaction)).toBe(true);
    expect(kit.locks.every((row) => row.vendorId === 'vendor-1')).toBe(true);
    await expect(useCase.execute(order.id, VENDOR)).rejects.toMatchObject({
      code: 'ORDER_TRANSITION_NOT_ALLOWED',
    });
    expect(kit.published).toHaveLength(1);
  });
  it.each([
    { status: 'pending_payment', paymentMethod: 'card' },
    { status: 'new', paymentMethod: 'card' },
    { status: 'new', paymentMethod: 'wallet' },
    { status: 'confirmed', paymentMethod: 'cod' },
    { status: 'cancelled', paymentMethod: 'cod' },
  ] as const)('refuses non-review COD state %j', async (options) => {
    const kit = await vendorOperationTestKit(options);
    const useCase = new AcceptVendorOrderUseCase(
      kit.transactions,
      kit.scope,
      kit.transition,
    );
    await expect(useCase.execute(kit.order.id, VENDOR)).rejects.toMatchObject({
      code: 'ORDER_TRANSITION_NOT_ALLOWED',
    });
    expect(kit.published).toEqual([]);
    expect(kit.orders.saved[0]).toEqual(kit.order);
  });
  it('denies cross-vendor acceptance and audits platform admin acceptance', async () => {
    const kit = await vendorOperationTestKit();
    const useCase = new AcceptVendorOrderUseCase(
      kit.transactions,
      kit.scope,
      kit.transition,
    );
    await expect(
      useCase.execute(kit.order.id, { ...VENDOR, vendorId: 'other' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const platform = await vendorOperationTestKit({ vendorId: 'platform-1' });
    const adminCase = new AcceptVendorOrderUseCase(
      platform.transactions,
      platform.scope,
      platform.transition,
    );
    expect(
      (
        await adminCase.execute(platform.order.id, {
          type: 'admin',
          id: 'admin',
        })
      ).status,
    ).toBe('confirmed');
    expect(platform.audit.rows).toHaveLength(1);
  });
});
