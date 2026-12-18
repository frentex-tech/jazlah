import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryRefundRepository } from '../domain/fakes/in-memory-refund.repository.fake';
import { ListOrderRefundsUseCase } from './list-order-refunds.use-case';

it('marks a card refund still pending after a day as overdue', async () => {
  const refunds = new InMemoryRefundRepository();
  const base = {
    orderId: 'order-1',
    userId: 'user-1',
    amount: Money.of(100),
    reason: 'x',
    actorId: null,
  };
  await refunds.create({
    ...base,
    destination: 'original',
    status: 'pending',
    paymentId: 'p',
  });
  await refunds.create({
    ...base,
    destination: 'wallet',
    status: 'succeeded',
    paymentId: null,
  });
  const clock = new FixedClock(new Date('2026-12-21T09:00:00.001Z'));
  const list = await new ListOrderRefundsUseCase(refunds, clock).execute(
    'order-1',
  );
  expect(list.map((refund) => refund.overdue)).toEqual([true, false]);
  expect(
    await new ListOrderRefundsUseCase(refunds, clock).execute('order-2'),
  ).toEqual([]);
});
