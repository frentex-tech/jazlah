import { FakePaymentProvider } from '@integrations/payments/testing';
import type { Job } from 'bullmq';
import { charityTestKit } from './application/charity-test-kit.fake';
import { CreateCharityContributionUseCase } from './application/create-charity-contribution.use-case';
import { ExpireCharityHoldsUseCase } from './application/expire-charity-holds.use-case';
import { CharityMaintenanceProcessor } from './charity-maintenance.processor';

it('ends an expired hold once when the job runs twice', async () => {
  const kit = charityTestKit(new FakePaymentProvider());
  const sacrifice = kit.charity.seedSacrifice();
  const { contribution } = await new CreateCharityContributionUseCase(
    kit.charity,
    kit.charity,
    kit.settings,
    kit.payments,
    kit.providers,
    kit.sessions,
    kit.transactions,
    kit.idempotency,
    kit.clock,
    kit.wallet,
    kit.bonus,
  ).execute(
    {
      userId: 'user-1',
      idempotencyKey: 'key-1',
      sacrificeId: sacrifice.id,
      shares: 1,
      intention: 'self',
      onBehalfOf: null,
      paymentMethod: 'mada',
    },
    'ar',
  );
  kit.clock.set(new Date('2026-12-20T09:16:00Z'));
  const processor = new CharityMaintenanceProcessor(
    new ExpireCharityHoldsUseCase(
      kit.charity,
      kit.charity,
      kit.payments,
      kit.transactions,
      kit.clock,
    ),
  );
  await processor.process({ name: 'expire-holds' } as Job);
  await processor.process({ name: 'expire-holds' } as Job);
  expect(await kit.charity.findContribution(contribution.id)).toMatchObject({
    status: 'failed',
  });
  expect(kit.payments.moves).toEqual([
    { id: kit.payments.attempts[0].id, to: 'cancelled' },
  ]);
});
