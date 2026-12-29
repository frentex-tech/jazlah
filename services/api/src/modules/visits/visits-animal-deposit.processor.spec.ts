import type { Job } from 'bullmq';
import { FakePaymentProvider } from '@integrations/payments/testing';
import { animalDepositTestKit } from './application/animal-deposit-test-kit.fake';
import { ExpireAnimalDepositsUseCase } from './application/expire-animal-deposits.use-case';
import { VisitsAnimalDepositProcessor } from './visits-animal-deposit.processor';

it('expires a due deposit once when the job runs twice', async () => {
  const kit = animalDepositTestKit(new FakePaymentProvider());
  const animal = await kit.seed();
  const processor = new VisitsAnimalDepositProcessor(
    new ExpireAnimalDepositsUseCase(
      { isEnabled: () => Promise.resolve(true) },
      kit.deadlines,
      kit.animals,
      kit.payments,
      kit.notices,
      { depositPayHours: () => Promise.resolve(48) },
      kit.transactions,
      kit.clock,
      kit.earnings,
    ),
    kit.sendRefunds,
  );
  kit.clock.set(new Date('2026-12-30T09:00:00Z'));
  await processor.process({ name: 'animal-deposit-expiry' } as Job);
  await processor.process({ name: 'animal-deposit-expiry' } as Job);
  expect((await kit.animals.findById(animal.id))?.status).toBe('cancelled');
  expect(kit.notices.sent).toEqual([
    { kind: 'animal_deposit_expired', animalId: animal.id },
  ]);
});
