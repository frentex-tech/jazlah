import type { Job } from 'bullmq';
import type { RelayNotificationsUseCase } from './application/relay-notifications.use-case';
import { InMemoryNotificationDeliveryRepository } from './domain/fakes/in-memory-notification-delivery.repository.fake';
import { NotificationMaintenanceProcessor } from './notification-maintenance.processor';
import { NotificationRetentionProcessor } from './notification-retention.processor';

it('runs relay independently of a failing retention job', async () => {
  const deliveries = new InMemoryNotificationDeliveryRepository();
  jest.spyOn(deliveries, 'purge').mockRejectedValue(new Error('purge failed'));
  const execute = jest.fn().mockResolvedValue(undefined);
  const relay = new NotificationMaintenanceProcessor({
    execute,
  } as unknown as RelayNotificationsUseCase);
  const retention = new NotificationRetentionProcessor(deliveries);

  await expect(retention.process({ name: 'purge' } as Job)).rejects.toThrow(
    'purge failed',
  );
  await relay.process({ name: 'scan' } as Job);
  expect(execute).toHaveBeenCalledTimes(1);
});
