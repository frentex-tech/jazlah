import { Money } from '@common/money/money';
import { ChooseOccasionCodBalanceUseCase } from './choose-occasion-cod-balance.use-case';
import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';

function setUp() {
  const kit = occasionTestKit();
  const useCase = new ChooseOccasionCodBalanceUseCase(
    kit.requests,
    kit.orders,
    kit.desk,
    kit.operations,
    kit.pickupPoints,
    kit.names,
    kit.transactions,
    kit.clock,
    kit.payments,
    kit.linkedAnimals,
  );
  const paid = async () => {
    kit.orders.states.set('order-1', {
      id: 'order-1',
      number: 'JZ-270104-0001',
      status: 'new',
      payments: [],
      refunds: [],
    });
    return kit.seed({ status: 'deposit_paid', orderId: 'order-1' });
  };
  return { ...kit, useCase, paid };
}

describe('ChooseOccasionCodBalanceUseCase', () => {
  it('schedules Ex A with its balance of 211,750 in cash on the order, locking the order first', async () => {
    const { useCase, paid, desk, orders, requests } = setUp();
    const request = await paid();
    const view = await useCase.execute(OCCASION_KIT.userId, request.id);
    expect(view.request.status).toBe('scheduled');
    expect(view.request.balanceMethod).toBe('cod');
    expect(view.request.events.at(-1)?.kind).toBe('balance_cod');
    expect(desk.cashParts).toEqual([{ orderId: 'order-1', amount: 211_750 }]);
    expect(orders.locks).toEqual(['order-1']);
    expect(requests.locks).toEqual([request.id]);
  });

  it('refuses PAYMENT_METHOD_NOT_AVAILABLE when cash is off for occasions or the balance is over the cap', async () => {
    const { useCase, paid, operations, desk } = setUp();
    const request = await paid();
    operations.operations = {
      ...operations.operations,
      codMax: Money.of(211_749),
    };
    await expect(
      useCase.execute(OCCASION_KIT.userId, request.id),
    ).rejects.toMatchObject({
      code: 'PAYMENT_METHOD_NOT_AVAILABLE',
      details: { method: 'cod' },
    });
    operations.operations = {
      ...operations.operations,
      codMax: null,
      codForOccasions: false,
    };
    await expect(
      useCase.execute(OCCASION_KIT.userId, request.id),
    ).rejects.toMatchObject({ code: 'PAYMENT_METHOD_NOT_AVAILABLE' });
    expect(desk.cashParts).toEqual([]);
  });

  it('refuses OCCASION_ACTION_NOT_ALLOWED before the deposit, and NOT_FOUND for another customer', async () => {
    const { useCase, seed, paid } = setUp();
    const accepted = await seed({ status: 'accepted' });
    await expect(
      useCase.execute(OCCASION_KIT.userId, accepted.id),
    ).rejects.toMatchObject({
      code: 'OCCASION_ACTION_NOT_ALLOWED',
      details: { action: 'choose_cod_balance' },
    });
    const request = await paid();
    await expect(
      useCase.execute(OCCASION_KIT.otherUserId, request.id),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('cancels an unpaid balance attempt the provider was asked about at once; PAYMENT_IN_PROGRESS while it cannot be asked (#959)', async () => {
    const { useCase, paid, desk, orders, payments, clock } = setUp();
    const request = await paid();
    await payments.start({
      orderId: 'order-1',
      part: 'balance',
      method: 'mada',
      amount: Money.of(211_750),
      webLocale: null,
      createdAt: clock.now(),
      idempotencyKey: 'pay-1',
    });
    payments.providerDown = true;
    await expect(
      useCase.execute(OCCASION_KIT.userId, request.id),
    ).rejects.toMatchObject({
      code: 'PAYMENT_IN_PROGRESS',
      details: { paymentId: 'payment-1' },
    });
    expect(desk.cashParts).toEqual([]);
    payments.providerDown = false;
    const view = await useCase.execute(OCCASION_KIT.userId, request.id);
    expect(view.request.status).toBe('scheduled');
    expect(payments.settled).toEqual(['payment-1']);
    expect((await orders.stateOf('order-1')).payments[0]?.status).toBe(
      'cancelled',
    );
    expect(desk.cashParts).toEqual([{ orderId: 'order-1', amount: 211_750 }]);
  });
});
