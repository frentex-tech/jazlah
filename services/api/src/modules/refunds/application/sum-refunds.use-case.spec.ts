import { Money } from '@common/money/money';
import { InMemoryRefundRepository } from '../domain/fakes/in-memory-refund.repository.fake';
import { SumRefundsUseCase } from './sum-refunds.use-case';

it('sums the refunds not failed made in [from, to)', async () => {
  const refunds = new InMemoryRefundRepository();
  const add = async (
    at: string,
    halalas: number,
    status: 'succeeded' | 'failed' | 'pending',
  ) => {
    refunds.now = new Date(at);
    await refunds.create({
      orderId: 'o',
      userId: 'u',
      amount: Money.of(halalas),
      destination: 'wallet',
      status,
      paymentId: null,
      reason: 'x',
      actorId: null,
    });
  };
  await add('2026-12-19T21:00:00Z', 1, 'succeeded');
  await add('2026-12-20T09:00:00Z', 100, 'succeeded');
  await add('2026-12-20T10:00:00Z', 20, 'pending');
  await add('2026-12-20T11:00:00Z', 5_000, 'failed');
  await add('2026-12-20T21:00:00Z', 7, 'succeeded');
  expect(
    await new SumRefundsUseCase(refunds).execute({
      from: new Date('2026-12-19T21:00:00Z'),
      to: new Date('2026-12-20T21:00:00Z'),
    }),
  ).toEqual({ totalHalalas: 121 });
});
