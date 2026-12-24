import { Money } from '@common/money/money';
import type { OccasionOrderPayment } from './occasion-order-payment.type';
import type { OccasionOrderRefund } from './occasion-order-refund.type';
import { refundOnCancel } from './refund-on-cancel';

const at = new Date('2027-01-04T09:00:00Z');
const payment = (
  id: string,
  amount: number,
  status: OccasionOrderPayment['status'] = 'captured',
): OccasionOrderPayment => ({
  id,
  part: 'deposit',
  status,
  method: 'mada',
  amount: Money.of(amount),
  createdAt: at,
  late: false,
});
const refund = (
  amount: number,
  status: OccasionOrderRefund['status'] = 'succeeded',
): OccasionOrderRefund => ({
  id: `r-${amount}`,
  amount: Money.of(amount),
  destination: 'wallet',
  status,
  paymentId: null,
  createdAt: at,
});

describe('refundOnCancel', () => {
  it('is 0 with no order, and Ex A’s 302,500 after both parts', () => {
    expect(refundOnCancel(null).halalas).toBe(0);
    expect(
      refundOnCancel({
        payments: [
          payment('b', 211_750),
          payment('d', 90_750),
          payment('x', 5_000, 'initiated'),
        ],
        refunds: [],
      }).halalas,
    ).toBe(302_500);
  });

  it('leaves out what was refunded, not a failed refund, never below 0', () => {
    expect(
      refundOnCancel({
        payments: [payment('d', 90_750)],
        refunds: [refund(750), refund(1, 'failed')],
      }).halalas,
    ).toBe(90_000);
    expect(
      refundOnCancel({ payments: [payment('d', 1)], refunds: [refund(2)] })
        .halalas,
    ).toBe(0);
  });

  it('leaves out a payment captured late and its own refund (§6.1)', () => {
    expect(
      refundOnCancel({
        payments: [
          { ...payment('late', 211_750), late: true },
          payment('b', 211_750),
          payment('d', 90_750),
        ],
        refunds: [{ ...refund(211_750), paymentId: 'late' }],
      }).halalas,
    ).toBe(302_500);
  });
});
