import { Money } from '@common/money/money';
import type { DbContext } from '@infra/database/db-context';
import type { PaymentAttempt } from '../domain/payment-attempt.type';
import { PrismaPaymentRepository } from './prisma-payment.repository';

const attempt = (status: PaymentAttempt['status']): PaymentAttempt => ({
  id: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
  orderId: '1c2d3e4f-5a6b-4e5f-8a6b-7f3a2c1e0b9d',
  charityContributionId: null,
  provider: 'geidea',
  method: 'card',
  amount: Money.of(12_345),
  status,
  providerRef: null,
  redirectUrl: null,
  createdAt: new Date('2026-12-08T09:00:00Z'),
});

function repository(updatedCount: number) {
  const updateMany = jest.fn().mockResolvedValue({ count: updatedCount });
  const createMany = jest.fn().mockResolvedValue({ count: 1 });
  const db = {
    client: { payment: { updateMany }, paymentLedgerEntry: { createMany } },
  } as unknown as DbContext;
  return { payments: new PrismaPaymentRepository(db), createMany };
}

describe('PrismaPaymentRepository.move ledger entries (#399)', () => {
  it.each([
    ['initiated', 'captured', 'capture'],
    ['failed', 'captured', 'capture'],
    ['captured', 'refunded', 'refund'],
  ] as const)('%s → %s appends one %s entry', async (from, to, kind) => {
    const { payments, createMany } = repository(1);
    await payments.move(attempt(from), to);
    expect(createMany).toHaveBeenCalledTimes(1);
    expect(createMany).toHaveBeenCalledWith({
      data: {
        paymentId: attempt(from).id,
        kind,
        amountHalalas: 12_345n,
      },
      skipDuplicates: true,
    });
  });

  it.each(['failed', 'cancelled'] as const)(
    'moving to %s writes no entry',
    async (to) => {
      const { payments, createMany } = repository(1);
      await payments.move(attempt('initiated'), to);
      expect(createMany).not.toHaveBeenCalled();
    },
  );

  it('writes no entry when another writer moved the payment first', async () => {
    const { payments, createMany } = repository(0);
    await expect(
      payments.move(attempt('initiated'), 'captured'),
    ).rejects.toMatchObject({ code: 'TRANSACTION_CONFLICT' });
    expect(createMany).not.toHaveBeenCalled();
  });

  it('recordOrderRefundLedger appends an idempotent refund entry keyed by orderRefundId (#746)', async () => {
    const { payments, createMany } = repository(1);
    await payments.recordOrderRefundLedger(
      attempt('captured').id,
      'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      Money.of(4_500),
    );
    expect(createMany).toHaveBeenCalledWith({
      data: {
        paymentId: attempt('captured').id,
        orderRefundId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
        kind: 'refund',
        amountHalalas: 4_500n,
      },
      skipDuplicates: true,
    });
  });
});
