import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryRefundRepository } from '../domain/fakes/in-memory-refund.repository.fake';
import { ListStuckCardRefundsUseCase } from './list-stuck-card-refunds.use-case';

describe('ListStuckCardRefundsUseCase (#748)', () => {
  it('returns failed card refunds and card refunds pending past 24h, excluding recent pending and wallet refunds', async () => {
    const repo = new InMemoryRefundRepository();
    const now = new Date('2026-12-22T12:00:00.000Z');
    const useCase = new ListStuckCardRefundsUseCase(repo, new FixedClock(now));

    // Overdue pending card refund (25h old) -> included
    repo.now = new Date('2026-12-21T11:00:00.000Z');
    const overdue = await repo.create({
      orderId: 'order-1',
      userId: 'user-1',
      amount: Money.of(5_000),
      destination: 'original',
      status: 'pending',
      paymentId: 'pay-1',
      reason: 'cancelled',
      actorId: null,
    });

    // Recent pending card refund (2h old) -> excluded
    repo.now = new Date('2026-12-22T10:00:00.000Z');
    await repo.create({
      orderId: 'order-2',
      userId: 'user-1',
      amount: Money.of(5_000),
      destination: 'original',
      status: 'pending',
      paymentId: 'pay-2',
      reason: 'cancelled',
      actorId: null,
    });

    // Failed card refund (1h old) -> included
    repo.now = new Date('2026-12-22T11:00:00.000Z');
    const failed = await repo.create({
      orderId: 'order-3',
      userId: 'user-1',
      amount: Money.of(3_000),
      destination: 'original',
      status: 'failed',
      paymentId: 'pay-3',
      reason: 'cancelled',
      actorId: null,
    });

    // Succeeded wallet refund -> excluded
    await repo.create({
      orderId: 'order-4',
      userId: 'user-1',
      amount: Money.of(2_000),
      destination: 'wallet',
      status: 'succeeded',
      paymentId: null,
      reason: 'cancelled',
      actorId: null,
    });

    const result = await useCase.execute();
    expect(result.map((r) => ({ id: r.id, overdue: r.overdue }))).toEqual([
      { id: overdue.id, overdue: true },
      { id: failed.id, overdue: false },
    ]);
  });
});
