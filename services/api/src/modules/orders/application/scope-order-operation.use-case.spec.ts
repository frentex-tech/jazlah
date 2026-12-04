import { vendorOperationTestKit } from './vendor-operation-test-kit.fake';
describe('ScopeOrderOperationUseCase', () => {
  it('locks with the token vendor under the caller transaction', async () => {
    const kit = await vendorOperationTestKit();
    const actor = {
      type: 'vendor',
      id: 'staff',
      vendorId: 'vendor-1',
    } as const;
    expect(
      await kit.transactions.run(() => kit.scope.execute(kit.order.id, actor)),
    ).toEqual(kit.order);
    expect(kit.locks).toEqual([
      { id: kit.order.id, vendorId: 'vendor-1', inTransaction: true },
    ]);
  });
  it('hides unknown and other vendor orders identically', async () => {
    const kit = await vendorOperationTestKit();
    const actor = { type: 'vendor', id: 'staff', vendorId: 'other' } as const;
    await expect(
      kit.transactions.run(() => kit.scope.execute(kit.order.id, actor)),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      kit.transactions.run(() => kit.scope.execute('missing', actor)),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
  it('restricts admin scope to the actual platform vendor', async () => {
    const partner = await vendorOperationTestKit();
    const actor = { type: 'admin', id: 'admin' } as const;
    await expect(
      partner.transactions.run(() =>
        partner.scope.execute(partner.order.id, actor),
      ),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const platform = await vendorOperationTestKit({ vendorId: 'platform-1' });
    expect(
      await platform.transactions.run(() =>
        platform.scope.execute(platform.order.id, actor),
      ),
    ).toEqual(platform.order);
    expect(platform.locks).toEqual([
      { id: platform.order.id, vendorId: 'platform-1', inTransaction: true },
    ]);
    const absent = await vendorOperationTestKit({ platformVendorId: null });
    await expect(
      absent.scope.execute(absent.order.id, actor),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(absent.locks).toEqual([]);
  });
});
