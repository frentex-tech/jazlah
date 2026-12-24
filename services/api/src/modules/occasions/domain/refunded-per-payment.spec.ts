import { Money } from '@common/money/money';
import type { OccasionOrderPayment } from './occasion-order-payment.type';
import type { OccasionOrderRefund } from './occasion-order-refund.type';
import { refundedPerPayment } from './refunded-per-payment';

const at = new Date('2027-01-04T09:00:00Z');
const payment = (id: string, amount: number): OccasionOrderPayment => ({
  id,
  part: id === 'b' ? 'balance' : 'deposit',
  status: 'captured',
  method: 'mada',
  amount: Money.of(amount),
  createdAt: at,
  late: false,
});
const refund = (
  amount: number,
  paymentId: string | null,
  status: OccasionOrderRefund['status'] = 'succeeded',
): OccasionOrderRefund => ({
  id: `r-${amount}-${paymentId}`,
  amount: Money.of(amount),
  destination: paymentId === null ? 'wallet' : 'original',
  status,
  paymentId,
  createdAt: at,
});
const halalas = (map: ReadonlyMap<string, Money>) =>
  Object.fromEntries([...map].map(([id, m]) => [id, m.halalas]));

describe('refundedPerPayment', () => {
  const payments = [payment('b', 211_750), payment('d', 90_750)];

  it('counts card refunds on their own payment, and none on a failed one', () => {
    expect(
      halalas(
        refundedPerPayment({
          payments,
          refunds: [refund(211_750, 'b'), refund(90_750, 'd', 'failed')],
        }),
      ),
    ).toEqual({ b: 211_750, d: 0 });
  });

  it('spreads a wallet refund over the payments newest first (Ex B’s 500,000 on a 3,000,000 balance)', () => {
    expect(
      halalas(
        refundedPerPayment({
          payments: [payment('b', 3_000_000), payment('d', 1_000_000)],
          refunds: [refund(500_000, null)],
        }),
      ),
    ).toEqual({ b: 500_000, d: 0 });
    expect(
      halalas(
        refundedPerPayment({ payments, refunds: [refund(302_500, null)] }),
      ),
    ).toEqual({ b: 211_750, d: 90_750 });
  });

  it('leaves out a payment captured late and its refund, never spreading it on the others', () => {
    expect(
      halalas(
        refundedPerPayment({
          payments: [
            { ...payment('late', 211_750), part: 'balance', late: true },
            ...payments,
          ],
          refunds: [refund(211_750, 'late')],
        }),
      ),
    ).toEqual({ b: 0, d: 0 });
  });
});
