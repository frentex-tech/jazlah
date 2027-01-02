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

describe('PrismaPaymentRepository.orderEvents (QA7 J-4)', () => {
  it("reports capture and refund ledger entries and failed attempts, without order refunds' entries (QA10 M-1)", async () => {
    const findMany = jest.fn().mockResolvedValue([
      {
        method: 'card',
        status: 'refunded',
        amountHalalas: 6_700n,
        updatedAt: new Date('2026-12-08T09:09:00Z'),
        ledgerEntries: [
          {
            kind: 'capture',
            amountHalalas: 6_700n,
            createdAt: new Date('2026-12-08T09:08:00Z'),
          },
          {
            kind: 'refund',
            amountHalalas: 6_700n,
            createdAt: new Date('2026-12-08T09:09:00Z'),
          },
        ],
      },
      {
        method: 'mada',
        status: 'failed',
        amountHalalas: 6_700n,
        updatedAt: new Date('2026-12-08T09:01:00Z'),
        ledgerEntries: [],
      },
    ]);
    const db = { client: { payment: { findMany } } } as unknown as DbContext;

    const events = await new PrismaPaymentRepository(db).orderEvents('o-1');

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: {
          ledgerEntries: {
            where: { kind: { in: ['capture', 'refund'] }, orderRefundId: null },
            orderBy: { createdAt: 'asc' },
          },
        },
      }),
    );
    expect(
      events.map(({ kind, at, amount, method }) => [
        kind,
        at.toISOString(),
        amount.halalas,
        method,
      ]),
    ).toEqual([
      ['captured', '2026-12-08T09:08:00.000Z', 6_700, 'card'],
      ['refunded', '2026-12-08T09:09:00.000Z', 6_700, 'card'],
      ['failed', '2026-12-08T09:01:00.000Z', 6_700, 'mada'],
    ]);
  });
});

describe('PrismaPaymentRepository refund order (#122)', () => {
  it.each(['listOfOrder', 'capturedOfOrder'] as const)(
    '%s lists newest first with the id breaking a createdAt tie',
    async (read) => {
      const createdAt = new Date('2026-12-08T09:00:00Z');
      const row = (id: string) => ({
        id,
        orderId: 'o-1',
        charityContributionId: null,
        occasionPart: null,
        provider: 'fake',
        webLocale: null,
        method: 'card',
        amountHalalas: 100n,
        status: 'captured',
        providerRef: null,
        redirectUrl: null,
        createdAt,
        updatedAt: createdAt,
      });
      // The database answers in the order asked for: the larger id first.
      const findMany = jest
        .fn()
        .mockResolvedValue([
          row('bbbbbbbb-0000-4000-8000-000000000000'),
          row('aaaaaaaa-0000-4000-8000-000000000000'),
        ]);
      const db = { client: { payment: { findMany } } } as unknown as DbContext;

      const listed = await new PrismaPaymentRepository(db)[read]('o-1');

      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        }),
      );
      expect(listed.map((p) => p.id)).toEqual([
        'bbbbbbbb-0000-4000-8000-000000000000',
        'aaaaaaaa-0000-4000-8000-000000000000',
      ]);
    },
  );
});

describe('PrismaPaymentRepository.listPendingLateRefunds', () => {
  it('queries pending refunds of order and charity payments only, oldest first, excluding visit/animal and backoff ids', async () => {
    const createdBefore = new Date('2026-12-29T11:59:00Z');
    const findMany = jest.fn().mockResolvedValue([
      {
        payment: {
          id: 'aaaaaaaa-0000-4000-8000-000000000000',
          orderId: 'o-1',
          charityContributionId: null,
          visitBookingId: null,
          reservedAnimalId: null,
          occasionPart: null,
          provider: 'geidea',
          webLocale: null,
          method: 'card',
          amountHalalas: 5_000n,
          status: 'captured',
          providerRef: 'aaaaaaaa-0000-4000-8000-000000000000',
          redirectUrl: null,
          createdAt: new Date('2026-12-29T11:00:00Z'),
        },
      },
    ]);
    const db = { client: { refund: { findMany } } } as unknown as DbContext;

    const listed = await new PrismaPaymentRepository(db).listPendingLateRefunds(
      createdBefore,
      25,
      ['bbbbbbbb-0000-4000-8000-000000000000'],
    );

    expect(findMany).toHaveBeenCalledWith({
      where: {
        status: 'pending',
        createdAt: { lte: createdBefore },
        paymentId: { notIn: ['bbbbbbbb-0000-4000-8000-000000000000'] },
        payment: {
          OR: [
            { orderId: { not: null } },
            { charityContributionId: { not: null } },
          ],
          visitBookingId: null,
          reservedAnimalId: null,
        },
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 25,
      include: { payment: true },
    });
    expect(listed).toHaveLength(1);
    expect(listed[0].id).toBe('aaaaaaaa-0000-4000-8000-000000000000');
  });
});

describe('PrismaPaymentRepository.listRecentlyCancelledOrderPayments', () => {
  it('queries cancelled order payments with a providerRef within the recent window, oldest updated first', async () => {
    const updatedSince = new Date('2026-12-29T11:30:00Z');
    const findMany = jest.fn().mockResolvedValue([
      {
        id: 'cccccccc-0000-4000-8000-000000000000',
        orderId: 'o-2',
        charityContributionId: null,
        visitBookingId: null,
        reservedAnimalId: null,
        occasionPart: null,
        provider: 'geidea',
        webLocale: null,
        method: 'card',
        amountHalalas: 8_000n,
        status: 'cancelled',
        providerRef: 'cccccccc-0000-4000-8000-000000000000',
        redirectUrl: null,
        createdAt: new Date('2026-12-29T11:25:00Z'),
      },
    ]);
    const db = { client: { payment: { findMany } } } as unknown as DbContext;

    const listed = await new PrismaPaymentRepository(
      db,
    ).listRecentlyCancelledOrderPayments(updatedSince, 20, [
      'dddddddd-0000-4000-8000-000000000000',
    ]);

    expect(findMany).toHaveBeenCalledWith({
      where: {
        orderId: { not: null },
        status: 'cancelled',
        providerRef: { not: null },
        updatedAt: { gte: updatedSince },
        id: { notIn: ['dddddddd-0000-4000-8000-000000000000'] },
      },
      orderBy: [{ updatedAt: 'asc' }, { id: 'asc' }],
      take: 20,
    });
    expect(listed).toHaveLength(1);
    expect(listed[0].id).toBe('cccccccc-0000-4000-8000-000000000000');
  });
});
