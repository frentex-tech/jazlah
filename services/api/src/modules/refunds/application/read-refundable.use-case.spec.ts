import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import {
  refundsTestKit,
  testOrder,
  testPayment,
} from './refunds-test-kit.fake';

describe('ReadRefundableUseCase', () => {
  it('reads the latest payment and the wallet part still held', async () => {
    const kit = refundsTestKit(new FakePaymentProvider());
    kit.payments.set('payment-1', testPayment());
    const order = testOrder({
      wallet: Money.of(5_000),
      walletRestored: Money.of(1_000),
    });
    expect(await kit.readRefundable.execute(order)).toEqual({
      total: Money.of(104_000),
      card: Money.of(100_000),
      cardPaymentId: 'payment-1',
    });
  });

  it('counts a payment captured late, that the provider is refunding whole, as nothing paid (review #730)', async () => {
    const kit = refundsTestKit(new FakePaymentProvider());
    kit.payments.set('payment-1', testPayment());
    kit.lateRefunding.add('payment-1');
    expect(
      await kit.readRefundable.execute(
        testOrder({ status: 'cancelled', wallet: Money.of(2_000) }),
      ),
    ).toEqual({
      total: Money.of(2_000),
      card: Money.zero(),
      cardPaymentId: null,
    });
  });

  it('counts a payment not captured as nothing paid', async () => {
    const kit = refundsTestKit(new FakePaymentProvider());
    kit.payments.set('payment-1', testPayment({ status: 'initiated' }));
    expect(await kit.readRefundable.execute(testOrder())).toEqual({
      total: Money.zero(),
      card: Money.zero(),
      cardPaymentId: null,
    });
  });
});

describe('ReadRefundableUseCase, an occasion order (contract §6.4)', () => {
  it('reads every captured payment, newest first, and the cash part once delivered (Ex C)', async () => {
    const kit = refundsTestKit(new FakePaymentProvider());
    kit.payments.set(
      'deposit',
      testPayment({ id: 'deposit', amount: Money.of(72_625) }),
    );
    kit.collected.set('order-1', 217_875);
    const order = testOrder({
      status: 'delivered',
      orderType: 'occasion',
      total: Money.of(290_500),
      codPart: Money.of(217_875),
    });

    expect(await kit.readRefundable.execute(order)).toEqual({
      total: Money.of(290_500),
      card: Money.of(72_625),
      cardPaymentId: 'deposit',
    });
  });

  it('counts an occasion pickup’s cash part once collected, nothing before', async () => {
    const kit = refundsTestKit(new FakePaymentProvider());
    kit.payments.set(
      'deposit',
      testPayment({ id: 'deposit', amount: Money.of(72_625) }),
    );
    const pickup = (status: 'ready' | 'collected') =>
      testOrder({
        status,
        fulfilment: 'pickup',
        orderType: 'occasion',
        total: Money.of(290_500),
        codPart: Money.of(217_875),
      });

    expect(
      (await kit.readRefundable.execute(pickup('collected'))).total,
    ).toEqual(Money.of(290_500));
    expect((await kit.readRefundable.execute(pickup('ready'))).total).toEqual(
      Money.of(72_625),
    );
  });

  it('leaves out a late capture being refunded whole beside a captured one', async () => {
    const kit = refundsTestKit(new FakePaymentProvider());
    kit.payments.set(
      'deposit',
      testPayment({ id: 'deposit', amount: Money.of(90_750) }),
    );
    kit.payments.set(
      'late',
      testPayment({
        id: 'late',
        amount: Money.of(211_750),
        createdAt: new Date('2026-12-21T08:00:00Z'),
      }),
    );
    kit.lateRefunding.add('late');

    expect(
      await kit.readRefundable.execute(
        testOrder({ orderType: 'occasion', total: Money.of(302_500) }),
      ),
    ).toEqual({
      total: Money.of(90_750),
      card: Money.of(90_750),
      cardPaymentId: 'deposit',
    });
  });
});
