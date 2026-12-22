import { Money } from '@common/money/money';
import type { RefundRecord } from './refund-record.type';
import { refundableOf } from './refundable-of';

const refund = (over: Partial<RefundRecord>): RefundRecord => ({
  id: 'r',
  orderId: 'o',
  userId: 'u',
  amount: Money.of(100),
  destination: 'wallet',
  status: 'succeeded',
  paymentId: null,
  reason: 'x',
  actorId: null,
  createdAt: new Date(0),
  ...over,
});
const captured = { id: 'p', amount: Money.of(7_000), captured: true };

describe('refundableOf', () => {
  it('is the captured payment and the wallet part, the card up to the payment', () => {
    expect(
      refundableOf({
        walletHeld: Money.of(3_000),
        payment: captured,
        refunds: [],
      }),
    ).toEqual({
      total: Money.of(10_000),
      card: Money.of(7_000),
      cardPaymentId: 'p',
    });
  });

  it('counts nothing for a payment not captured, nor the card', () => {
    expect(
      refundableOf({
        walletHeld: Money.of(3_000),
        payment: { ...captured, captured: false },
        refunds: [],
      }),
    ).toEqual({
      total: Money.of(3_000),
      card: Money.zero(),
      cardPaymentId: null,
    });
  });

  it('takes off refunds not failed, and leaves the card what it has not refunded yet (QA H-7)', () => {
    const result = refundableOf({
      walletHeld: Money.zero(),
      payment: captured,
      refunds: [
        refund({
          amount: Money.of(1_000),
          destination: 'original',
          paymentId: 'p',
          status: 'pending',
        }),
        refund({ amount: Money.of(500), status: 'failed' }),
      ],
    });
    expect(result).toEqual({
      total: Money.of(6_000),
      card: Money.of(6_000),
      cardPaymentId: 'p',
    });
  });

  it('caps the card at what it has not refunded, and closes it once all of it is', () => {
    const cardRefund = (halalas: number) =>
      refund({
        amount: Money.of(halalas),
        destination: 'original',
        paymentId: 'p',
      });
    expect(
      refundableOf({
        walletHeld: Money.of(3_000),
        payment: captured,
        refunds: [cardRefund(3_000), cardRefund(1_000)],
      }),
    ).toEqual({
      total: Money.of(6_000),
      card: Money.of(3_000),
      cardPaymentId: 'p',
    });
    expect(
      refundableOf({
        walletHeld: Money.of(3_000),
        payment: captured,
        refunds: [cardRefund(3_000), cardRefund(4_000)],
      }),
    ).toEqual({
      total: Money.of(3_000),
      card: Money.zero(),
      cardPaymentId: null,
    });
  });

  it('gives the card at most what is left in total, and a failed card refund frees it again', () => {
    const result = refundableOf({
      walletHeld: Money.zero(),
      payment: captured,
      refunds: [
        refund({ amount: Money.of(6_999) }),
        refund({
          amount: Money.of(7_000),
          destination: 'original',
          paymentId: 'p',
          status: 'failed',
        }),
      ],
    });
    expect(result).toEqual({
      total: Money.of(1),
      card: Money.of(1),
      cardPaymentId: 'p',
    });
  });

  it('is zero once everything came back', () => {
    expect(
      refundableOf({
        walletHeld: Money.of(100),
        payment: null,
        refunds: [refund({})],
      }),
    ).toEqual({ total: Money.zero(), card: Money.zero(), cardPaymentId: null });
  });

  it('counts the cash a courier collected, to the wallet only, less refunds', () => {
    expect(
      refundableOf({
        walletHeld: Money.of(1_500),
        cashCollected: Money.of(6_134),
        payment: null,
        refunds: [refund({ amount: Money.of(634) })],
      }),
    ).toEqual({
      total: Money.of(7_000),
      card: Money.zero(),
      cardPaymentId: null,
    });
  });
});
