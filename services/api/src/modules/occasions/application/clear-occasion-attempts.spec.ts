import { Money } from '@common/money/money';
import type { OccasionOrderPayment } from '../domain/occasion-order-payment.type';
import type { OccasionOrderState } from '../domain/occasion-order-state.type';
import { clearOccasionAttempts } from './clear-occasion-attempts';

const NOW = new Date('2027-01-04T09:05:00Z');
const WINDOW = 10 * 60 * 1_000;

function attempt(
  over: Partial<OccasionOrderPayment> = {},
): OccasionOrderPayment {
  return {
    id: 'payment-1',
    part: 'deposit',
    status: 'initiated',
    method: 'mada',
    amount: Money.of(90_750),
    createdAt: new Date('2027-01-04T09:00:00Z'),
    late: false,
    ...over,
  };
}

function orderWith(...payments: OccasionOrderPayment[]): OccasionOrderState {
  return {
    id: 'order-1',
    number: 'JZ-1',
    status: 'pending_payment',
    payments,
    refunds: [],
  };
}

function run(
  order: OccasionOrderState,
  checked: string[],
  reuse: Pick<OccasionOrderPayment, 'part' | 'method'> | null = {
    part: 'deposit',
    method: 'mada',
  },
) {
  const cancelled: string[] = [];
  const payments = {
    cancelStale: (id: string) => {
      cancelled.push(id);
      return Promise.resolve();
    },
  };
  return {
    cancelled,
    result: clearOccasionAttempts(
      payments,
      order,
      ['deposit', 'full'],
      new Set(checked),
      NOW,
      WINDOW,
      reuse,
    ),
  };
}

describe('clearOccasionAttempts', () => {
  it('cancels an attempt under 10 minutes old the provider was asked about, even for the same part and method (#959)', async () => {
    const { result, cancelled } = run(orderWith(attempt()), ['payment-1']);
    await expect(result).resolves.toBeNull();
    expect(cancelled).toEqual(['payment-1']);
  });

  it('reuses an attempt it could not ask about for the same part and method under 10 minutes old', async () => {
    const { result, cancelled } = run(orderWith(attempt()), []);
    await expect(result).resolves.toBe('payment-1');
    expect(cancelled).toEqual([]);
  });

  it.each([
    ['another method', attempt({ method: 'card' })],
    ['the other first part', attempt({ part: 'full' })],
    [
      '10 minutes or older',
      attempt({ createdAt: new Date('2027-01-04T08:55:00Z') }),
    ],
  ])(
    'answers PAYMENT_IN_PROGRESS for an attempt it could not ask about: %s',
    async (_, payment) => {
      const { result, cancelled } = run(orderWith(payment), []);
      await expect(result).rejects.toMatchObject({
        code: 'PAYMENT_IN_PROGRESS',
        details: { paymentId: 'payment-1' },
      });
      expect(cancelled).toEqual([]);
    },
  );

  it('leaves settled attempts and other parts alone', async () => {
    const { result, cancelled } = run(
      orderWith(
        attempt({ id: 'p-captured', status: 'captured' }),
        attempt({ id: 'p-balance', part: 'balance' }),
      ),
      [],
      null,
    );
    await expect(result).resolves.toBeNull();
    expect(cancelled).toEqual([]);
  });
});
