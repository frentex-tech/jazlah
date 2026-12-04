import type { Queue } from 'bullmq';
import type { OutboxStore } from '@infra/database/outbox-store';
import { InMemoryNotificationDeliveryRepository } from '../domain/fakes/in-memory-notification-delivery.repository.fake';
import { RelayNotificationsUseCase } from './relay-notifications.use-case';
it('repeated scans enqueue stable ids and never mark an event processed before materialization', async () => {
  const add = jest.fn(() => Promise.resolve());
  const outbox = {
    pending: () => Promise.resolve([{ id: 'event-id' }]),
    complete: jest.fn(),
  };
  const repo = new InMemoryNotificationDeliveryRepository();
  const relay = new RelayNotificationsUseCase(
    outbox as unknown as OutboxStore,
    repo,
    { add } as unknown as Queue,
  );
  await relay.execute();
  await relay.execute();
  expect(add.mock.calls).toHaveLength(2);
  expect(add.mock.calls[0]).toEqual(add.mock.calls[1]);
  expect(outbox.complete).not.toHaveBeenCalled();
});
