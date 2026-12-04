import type { SmsConfig } from '@config/sms-config.type';
import type { DbContext } from '@infra/database/db-context';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import type { CustomerProfilesService } from '@modules/customers';
import type { UsersService } from '@modules/users';
import { PrismaNotificationDeliveryRepository } from './prisma-notification-delivery.repository';

it.each([
  ['short batch', 2],
  ['full batches', 5],
])('bounds retention with %s', async (scenario, batches) => {
  const execute = jest.fn().mockResolvedValue(1_000);
  if (scenario === 'short batch')
    execute.mockResolvedValueOnce(1_000).mockResolvedValueOnce(3);
  const repository = new PrismaNotificationDeliveryRepository(
    { client: { $executeRaw: execute } } as unknown as DbContext,
    {} as TransactionRunner,
    {} as UsersService,
    {} as CustomerProfilesService,
    {} as SmsConfig,
  );
  await repository.purge();
  expect(execute).toHaveBeenCalledTimes(batches);
  expect(execute).toHaveBeenCalledWith(
    expect.anything(),
    expect.any(Date),
    1_000,
  );
});
