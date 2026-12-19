import { Money } from '@common/money/money';
import { InMemoryRefundRepository } from '../domain/fakes/in-memory-refund.repository.fake';
import { SumRefundsForOrdersUseCase } from './sum-refunds-for-orders.use-case';

describe('SumRefundsForOrdersUseCase', () => {
  const refunds = new InMemoryRefundRepository();
  const add = (
    orderId: string,
    halalas: number,
    status: 'succeeded' | 'failed' | 'pending',
  ) =>
    refunds.create({
      orderId,
      userId: 'u',
      amount: Money.of(halalas),
      destination: status === 'pending' ? 'original' : 'wallet',
      status,
      paymentId: null,
      reason: 'x',
      actorId: null,
    });

  beforeAll(async () => {
    await add('partial', 1, 'succeeded');
    await add('multi', 2_500, 'succeeded');
    await add('multi', 1_000, 'succeeded');
    await add('multi', 700, 'pending');
    await add('multi', 9_999, 'failed');
    await add('only-pending', 300, 'pending');
    await add('not-asked', 50, 'succeeded');
  });

  it('sums each order’s succeeded refunds: one partial, several, none completed', async () => {
    const sums = await new SumRefundsForOrdersUseCase(refunds).execute([
      'partial',
      'multi',
      'only-pending',
      'never-refunded',
    ]);

    expect(sums).toEqual(
      new Map([
        ['partial', 1],
        ['multi', 3_500],
      ]),
    );
  });

  it('answers an empty map for no orders', async () => {
    expect(await new SumRefundsForOrdersUseCase(refunds).execute([])).toEqual(
      new Map(),
    );
  });
});
