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
