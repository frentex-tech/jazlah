import type { OutboxStore } from '@infra/database/outbox-store';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import type { UsersService } from '@modules/users';
import { InMemoryNotificationDeliveryRepository } from '../domain/fakes/in-memory-notification-delivery.repository.fake';
import { MaterializeNotificationUseCase } from './materialize-notification.use-case';
const userId = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const orderId = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
const sacrificeId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
function setup(
  kind = 'confirmed',
  about: Record<string, string> = { orderId },
) {
  const event = {
    id: 'event',
    processedAt: null,
    topic: 'notifications.transactional',
    payload: { kind, userId, ...about },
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
    target: { route: 'order', id: orderId },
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
it('opens the batch for a charity sacrifice, without SMS', async () => {
  const kit = setup('charity_executed', { charitySacrificeId: sacrificeId });
  await kit.service.execute('event');
  expect(kit.save.mock.calls[0]?.[0]).toMatchObject({
    target: { route: 'charity', id: sacrificeId },
    sms: false,
    en: { title: 'Your Sahm Al-Khair share is done' },
  });
});
it('drops an event that names neither an order nor a sacrifice', async () => {
  const kit = setup('charity_executed', {});
  await kit.service.execute('event');
  expect(kit.save).not.toHaveBeenCalled();
  expect(kit.outbox.complete).toHaveBeenCalledWith('event');
});
it('names the courier and the new delivery date, opening the order, without SMS (DLV-DSH-1)', async () => {
  const assigned = setup('courier_assigned', { orderId, courierName: 'سالم' });
  await assigned.service.execute('event');
  expect(assigned.save.mock.calls[0]?.[0]).toMatchObject({
    target: { route: 'order', id: orderId },
    sms: false,
    ar: { body: 'تم تعيين المندوب سالم لطلبك' },
    en: { body: 'Courier سالم is assigned to your order.' },
  });
  const moved = setup('delivery_rescheduled', { orderId, date: '2026-12-23' });
  await moved.service.execute('event');
  expect(moved.save.mock.calls[0]?.[0]).toMatchObject({
    ar: { body: 'تغيّر موعد توصيل طلبك إلى الأربعاء 23 ديسمبر' },
    en: {
      body: 'Your order’s delivery date changed to Wednesday 23 December.',
    },
  });
});
