import { Money } from '@common/money/money';
import { InMemoryAnimalPayments } from '../application/in-memory-animal-payments.fake';
import { PaymentsReservedAnimalPaymentViews } from './payments-reserved-animal-payment-views';

describe('PaymentsReservedAnimalPaymentViews', () => {
  function setup(
    options: { walletOn?: boolean; balance?: number; base?: string } = {},
  ) {
    const payments = new InMemoryAnimalPayments();
    const views = new PaymentsReservedAnimalPaymentViews(
      payments,
      { publicBaseUrl: 'base' in options ? options.base : 'https://api.test' },
      { isEnabled: () => Promise.resolve(options.walletOn ?? false) },
      { execute: () => Promise.resolve(Money.of(options.balance ?? 0)) },
    );
    const pay = (animalId: string) =>
      payments.create({
        orderId: null,
        reservedAnimalId: animalId,
        provider: 'fake',
        method: 'mada',
        amount: Money.of(50_000),
        createdAt: new Date('2026-12-28T09:00:00.000Z'),
      });
    return { payments, views, pay };
  }

  it('maps each animal’s latest attempt, with its kept page while initiated', async () => {
    const { payments, views, pay } = setup();
    const old = await pay('animal-1');
    await payments.move(old, 'cancelled');
    const latest = await pay('animal-1');
    await payments.storeIntent(latest.id, 'ref-1', 'https://pay.test/1');
    await pay('animal-2');

    const map = await views.latestDepositsOf(['animal-1', 'animal-2', 'none']);

    expect([...map.keys()]).toEqual(['animal-1', 'animal-2']);
    expect(map.get('animal-1')).toMatchObject({
      id: latest.id,
      status: 'initiated',
      method: 'mada',
      nextAction: {
        type: 'redirect',
        redirectUrl: 'https://pay.test/1',
        returnUrl:
          'https://api.test/v1/webhooks/payments/fake/return/animal/animal-1',
      },
    });
    // No page kept yet: nothing to open.
    expect(map.get('animal-2')?.nextAction).toBeNull();
  });

  it('uses the localized web return URL when the attempt has webLocale', async () => {
    const { payments, views } = setup();
    const attempt = await payments.create({
      orderId: null,
      reservedAnimalId: 'animal-web',
      provider: 'fake',
      method: 'mada',
      webLocale: 'en',
      amount: Money.of(50_000),
      createdAt: new Date('2026-12-28T09:00:00.000Z'),
    });
    await payments.storeIntent(attempt.id, 'ref-web', 'https://pay.test/web');

    const map = await views.latestDepositsOf(['animal-web']);
    expect(map.get('animal-web')?.nextAction).toEqual({
      type: 'redirect',
      redirectUrl: 'https://pay.test/web',
      returnUrl:
        'https://api.test/v1/webhooks/payments/fake/return/animal/animal-web/web/en',
    });
  });

  it('shows the kept deposit, not a later attempt refunded as a late capture (P5A-1)', async () => {
    const { payments, views, pay } = setup();
    const kept = await pay('animal-1');
    const late = await pay('animal-1');
    await payments.move(kept, 'captured');
    await payments.move(late, 'refunded');

    expect(
      (await views.latestDepositsOf(['animal-1'])).get('animal-1'),
    ).toMatchObject({ id: kept.id, status: 'captured' });
  });

  it('shows the kept deposit while a late capture is still captured with its refund pending, and a vendor-refunded one alone (P5A2-3)', async () => {
    const { payments, views, pay } = setup();
    const kept = await pay('animal-1');
    const late = await pay('animal-1');
    await payments.move(kept, 'captured');
    await payments.move(late, 'captured');
    await payments.startRefund(late, 'late_capture');
    expect(
      (await views.latestDepositsOf(['animal-1'])).get('animal-1'),
    ).toMatchObject({ id: kept.id, status: 'captured' });

    const only = await pay('animal-2');
    await payments.move(only, 'captured');
    await payments.startRefund(only, 'animal_deposit_refund');
    expect(
      (await views.latestDepositsOf(['animal-2'])).get('animal-2'),
    ).toMatchObject({ id: only.id });
  });

  it('keeps showing the kept deposit when the vendor cancels while a late capture is being refunded (P5A4-2)', async () => {
    const { payments, views, pay } = setup();
    const kept = await pay('animal-1');
    const late = await pay('animal-1');
    await payments.move(kept, 'captured');
    await payments.move(late, 'captured');
    await payments.startRefund(late, 'late_capture');
    // The vendor cancels: the kept deposit gets its own refund while the late one is pending.
    await payments.startRefund(kept, 'animal_deposit_refund');
    expect(
      (await views.latestDepositsOf(['animal-1'])).get('animal-1'),
    ).toMatchObject({ id: kept.id, status: 'captured' });

    await payments.move(late, 'refunded');
    await payments.move(kept, 'refunded');
    expect(
      (await views.latestDepositsOf(['animal-1'])).get('animal-1'),
    ).toMatchObject({ id: kept.id, status: 'refunded' });
  });

  it('shows no attempt when the only one was refunded as a late capture (P5A5-1)', async () => {
    const { payments, views, pay } = setup();
    const abandoned = await pay('animal-1');
    await payments.move(abandoned, 'captured');
    await payments.startRefund(abandoned, 'late_capture');

    expect((await views.latestDepositsOf(['animal-1'])).has('animal-1')).toBe(
      false,
    );
  });

  it('shows no page once the attempt is no longer initiated, or without a base URL', async () => {
    const { payments, views, pay } = setup();
    const attempt = await pay('animal-1');
    await payments.storeIntent(attempt.id, 'ref-1', 'https://pay.test/1');
    await payments.move(attempt, 'captured');
    expect(
      (await views.latestDepositsOf(['animal-1'])).get('animal-1'),
    ).toMatchObject({ status: 'captured', nextAction: null });

    const noBase = setup({ base: undefined });
    const open = await noBase.pay('animal-1');
    await noBase.payments.storeIntent(open.id, 'ref-1', 'https://pay.test/1');
    expect(
      (await noBase.views.latestDepositsOf(['animal-1'])).get('animal-1')
        ?.nextAction,
    ).toBeNull();
  });

  it('lists mada and card only while the wallet is off', async () => {
    const { views } = setup({ walletOn: false, balance: 999_999 });

    const methods = await views.depositMethodsFor('user-1', Money.of(50_000));

    expect(methods.items.map((i) => i.method)).toEqual(['mada', 'card']);
    expect(methods.walletBalance.halalas).toBe(0);
    expect(methods.total.halalas).toBe(50_000);
  });

  it('offers the wallet when its balance covers the deposit, else INSUFFICIENT_BALANCE', async () => {
    const enough = await setup({
      walletOn: true,
      balance: 50_000,
    }).views.depositMethodsFor('user-1', Money.of(50_000));
    expect(enough.items[2]).toEqual({
      method: 'wallet',
      isAvailable: true,
      reason: null,
    });
    expect(enough.walletBalance.halalas).toBe(50_000);

    const short = await setup({
      walletOn: true,
      balance: 49_999,
    }).views.depositMethodsFor('user-1', Money.of(50_000));
    expect(short.items[2]).toEqual({
      method: 'wallet',
      isAvailable: false,
      reason: 'INSUFFICIENT_BALANCE',
    });
  });
});
