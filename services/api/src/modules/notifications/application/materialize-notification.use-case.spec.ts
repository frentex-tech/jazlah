import type { OutboxStore } from '@infra/database/outbox-store';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import type { UsersService } from '@modules/users';
import { InMemoryNotificationDeliveryRepository } from '../domain/fakes/in-memory-notification-delivery.repository.fake';
import { MaterializeNotificationUseCase } from './materialize-notification.use-case';
const userId = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const orderId = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
function setup(kind = 'confirmed') {
  const event = {
    id: 'event',
    processedAt: null,
    topic: 'notifications.transactional',
    payload: { kind, userId, orderId },
  };
  const repo = new InMemoryNotificationDeliveryRepository();
  const save = jest.spyOn(repo, 'save');
  const outbox = {
    find: () => Promise.resolve(event),
    complete: jest.fn(() => Promise.resolve()),
  };
  const users = { lockForWrite: () => Promise.resolve({ disabledAt: null }) };
  const service = new MaterializeNotificationUseCase(
    repo,
    {
      run: (work: () => Promise<void>) => work(),
    } as unknown as TransactionRunner,
    outbox as unknown as OutboxStore,
    users as unknown as UsersService,
  );
  return { service, save, repo, outbox, event };
}
it('stores both languages and routes critical SMS, idempotently', async () => {
  const kit = setup();
  await kit.service.execute('event');
  await kit.service.execute('event');
  expect(kit.save.mock.calls[0]?.[0]).toMatchObject({
    eventId: 'event',
    userId,
    sms: true,
    ar: { title: 'تأكد طلبك' },
    en: { title: 'Order confirmed' },
  });
  expect(kit.repo.events.size).toBe(1);
  expect(kit.outbox.complete).toHaveBeenCalledWith('event');
});
it('has no template or producer for new/pending payment', async () => {
  for (const kind of ['new', 'pending_payment']) {
    const kit = setup(kind);
    await kit.service.execute('event');
    expect(kit.save).not.toHaveBeenCalled();
  }
});
it('uses payment-expiry wording without SMS', async () => {
  const kit = setup('payment_expired');
  await kit.service.execute('event');
  expect(kit.save.mock.calls[0]?.[0]).toMatchObject({
    sms: false,
    en: { title: 'Payment time expired' },
  });
});
