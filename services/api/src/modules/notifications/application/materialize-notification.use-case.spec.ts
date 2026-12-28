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
it('fills the occasion texts and opens the request, without SMS (OCC-API-1)', async () => {
  const occasionRequestId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const quoted = setup('occasion_quoted', {
    occasionRequestId,
    number: 'OC-1043',
    expiresAt: '2027-01-06T11:00:00.000Z',
  });
  await quoted.service.execute('event');
  expect(quoted.save.mock.calls[0]?.[0]).toMatchObject({
    target: { route: 'occasion', id: occasionRequestId },
    sms: false,
    ar: { body: 'عرض سعر طلبك OC-1043 جاهز، راجعه قبل الأربعاء 6 يناير 14:00' },
    en: {
      body: 'Your quote for OC-1043 is ready. Review it before Wednesday 6 January 14:00.',
    },
  });
  const rejected = setup('occasion_rejected', {
    occasionRequestId,
    number: 'OC-1043',
    reason: 'لا يتوفر العدد',
  });
  await rejected.service.execute('event');
  expect(rejected.save.mock.calls[0]?.[0]).toMatchObject({
    ar: { body: 'اعتذرنا عن طلب المناسبة OC-1043: لا يتوفر العدد' },
  });
  const expired = setup('occasion_expired', {
    occasionRequestId,
    number: 'OC-1043',
  });
  await expired.service.execute('event');
  expect(expired.save.mock.calls[0]?.[0]).toMatchObject({
    ar: { body: 'انتهت صلاحية عرض OC-1043، تقدر تطلب عرض جديد' },
    en: { body: 'The quote for OC-1043 expired. You can ask for a new one.' },
  });
});
it('fills the balance and reminder texts, with SMS except for d3 (OCC-API-2)', async () => {
  const occasionRequestId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const due = setup('occasion_balance_due', {
    occasionRequestId,
    number: 'OC-1042',
    dueAt: '2027-01-12T21:00:00.000Z',
  });
  await due.service.execute('event');
  expect(due.save.mock.calls[0]?.[0]).toMatchObject({
    target: { route: 'occasion', id: occasionRequestId },
    sms: true,
    ar: { body: 'باقي مبلغ طلب OC-1042 مستحق قبل الأربعاء 13 يناير 00:00' },
    en: {
      body: 'The balance for OC-1042 is due before Wednesday 13 January 00:00.',
    },
  });
  const overdue = setup('occasion_balance_overdue', {
    occasionRequestId,
    number: 'OC-1042',
  });
  await overdue.service.execute('event');
  expect(overdue.save.mock.calls[0]?.[0]).toMatchObject({
    sms: true,
    ar: { body: 'ما وصلنا باقي مبلغ OC-1042، ادفعه عشان نجهّز طلبك' },
    en: {
      body: 'We haven’t received the balance for OC-1042. Pay it so we can prepare your order.',
    },
  });
  const d3 = setup('occasion_reminder_d3', {
    occasionRequestId,
    number: 'OC-1042',
  });
  await d3.service.execute('event');
  expect(d3.save.mock.calls[0]?.[0]).toMatchObject({
    sms: false,
    ar: { body: 'باقي 3 أيام على مناسبتك، طلبك OC-1042 في الموعد' },
    en: { body: '3 days to your occasion. Order OC-1042 is on schedule.' },
  });
  const d1 = setup('occasion_reminder_d1', {
    occasionRequestId,
    number: 'OC-1042',
    windowStart: '12:00',
    windowEnd: '14:00',
  });
  await d1.service.execute('event');
  expect(d1.save.mock.calls[0]?.[0]).toMatchObject({
    sms: true,
    ar: { body: 'مناسبتك بكرة، نوصل بين 12:00 و14:00' },
    en: {
      body: 'Your occasion is tomorrow. We arrive between 12:00 and 14:00.',
    },
  });
});
it('drops a reminder whose window is not HH:mm (OCC-API-2)', async () => {
  const kit = setup('occasion_reminder_d1', {
    occasionRequestId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    number: 'OC-1042',
    windowStart: '12:00:00',
    windowEnd: '14:00',
  });
  await kit.service.execute('event');
  expect(kit.save).not.toHaveBeenCalled();
  expect(kit.outbox.complete).toHaveBeenCalledWith('event');
});
it('keeps a 500-emoji reject reason (1000 UTF-16 units)', async () => {
  const reason = '🐑'.repeat(500);
  const kit = setup('occasion_rejected', {
    occasionRequestId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    number: 'OC-1043',
    reason,
  });
  await kit.service.execute('event');
  expect(kit.save.mock.calls[0]?.[0]).toMatchObject({
    ar: { body: `اعتذرنا عن طلب المناسبة OC-1043: ${reason}` },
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
it('fills the feed moderation texts and opens the feed targets, without SMS (moderation.md §9)', async () => {
  const listingId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  const removed = setup('feed_listing_removed', {
    feedListingId: listingId,
    titleAr: 'شعير بلدي',
    titleEn: 'Local barley',
  });
  await removed.service.execute('event');
  expect(removed.save.mock.calls[0]?.[0]).toMatchObject({
    target: { route: 'feed_listing', id: listingId },
    sms: false,
    ar: {
      title: 'تم حذف إعلان',
      body: 'تم حذف إعلانك «شعير بلدي»، افتحه لمعرفة السبب',
    },
    en: { body: 'Your post "Local barley" was removed. Open it to see why' },
  });
  const banned = setup('feed_banned', { feedUserId: userId, reason: 'احتيال' });
  await banned.service.execute('event');
  expect(banned.save.mock.calls[0]?.[0]).toMatchObject({
    target: { route: 'feed', id: userId },
    ar: { title: 'تم إيقافك', body: 'تم إيقافك من سوق الأعلاف: احتيال' },
  });
  const applicationId = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
  const approved = setup('feed_seller_approved', {
    feedSellerApplicationId: applicationId,
  });
  await approved.service.execute('event');
  expect(approved.save.mock.calls[0]?.[0]).toMatchObject({
    target: { route: 'feed_seller', id: applicationId },
    en: { title: "You're a seller now" },
  });
});
it('drops a feed home notice addressed to another user than its recipient', async () => {
  const kit = setup('feed_unbanned', { feedUserId: orderId });
  await kit.service.execute('event');
  expect(kit.save).not.toHaveBeenCalled();
  expect(kit.outbox.complete).toHaveBeenCalledWith('event');
});
it('fills the feed texts and opens the listing or the buy request, without SMS (feed.md §7)', async () => {
  const feedListingId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  const feedBuyRequestId = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
  const expiring = setup('feed_listing_expiring', {
    feedListingId,
    title: 'برسيم حجازي درجة أولى',
    expiresAt: '2027-01-06T11:00:00.000Z',
  });
  await expiring.service.execute('event');
  expect(expiring.save.mock.calls[0]?.[0]).toMatchObject({
    target: { route: 'feed_listing', id: feedListingId },
    sms: false,
    ar: {
      title: 'إعلانك قارب على الانتهاء',
      body: '«برسيم حجازي درجة أولى» ينتهي الأربعاء 6 يناير 14:00، جدّده ليبقى ظاهرًا',
    },
    en: {
      title: 'Your listing ends soon',
      body: '"برسيم حجازي درجة أولى" ends Wednesday 6 January 14:00. Renew it to keep it live',
    },
  });
  const expired = setup('feed_listing_expired', {
    feedListingId,
    title: 'Alfalfa {expiresAt}',
  });
  await expired.service.execute('event');
  expect(expired.save.mock.calls[0]?.[0]).toMatchObject({
    target: { route: 'feed_listing', id: feedListingId },
    sms: false,
    ar: { body: '«Alfalfa {expiresAt}» لم يعد ظاهرًا، تقدر تجدّده من إعلاناتي' },
    en: {
      title: 'Your listing ended',
      body: '"Alfalfa {expiresAt}" is no longer live. Renew it from My listings',
    },
  });
  const conversationId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const responded = setup('feed_buy_request_responded', {
    feedBuyRequestId,
    conversationId,
    titleAr: 'مطلوب 5 طن برسيم',
    titleEn: 'Wanted: 5 ton Alfalfa',
  });
  await responded.service.execute('event');
  expect(responded.save.mock.calls[0]?.[0]).toMatchObject({
    target: { route: 'feed_buy_request', id: feedBuyRequestId, conversationId },
    sms: false,
    ar: {
      title: 'رد جديد على طلبك',
      body: 'بائع رد على طلبك «مطلوب 5 طن برسيم»، افتح المحادثة',
    },
    en: {
      title: 'New reply to your request',
      body: 'A seller replied to "Wanted: 5 ton Alfalfa". Open the chat',
    },
  });
});
it('keeps an 80-emoji listing title and drops a longer one', async () => {
  const feedListingId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  const kept = setup('feed_listing_expired', {
    feedListingId,
    title: '🐑'.repeat(80),
  });
  await kept.service.execute('event');
  expect(kept.save).toHaveBeenCalled();
  const dropped = setup('feed_listing_expired', {
    feedListingId,
    title: 'a'.repeat(161),
  });
  await dropped.service.execute('event');
  expect(dropped.save).not.toHaveBeenCalled();
  expect(dropped.outbox.complete).toHaveBeenCalledWith('event');
});
it('fills the animal texts, picks the variant and opens the animal, without SMS (animals.md §7)', async () => {
  const reservedAnimalId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const registered = setup('animal_registered', {
    reservedAnimalId,
    tag: 'SA-4471',
    vendorAr: 'مزرعة الخير',
    vendorEn: 'Al Khair Farm',
    hours: '48',
  });
  await registered.service.execute('event');
  expect(registered.save.mock.calls[0]?.[0]).toMatchObject({
    target: { route: 'animal', id: reservedAnimalId },
    sms: false,
    ar: {
      body: 'سجّل لك مزرعة الخير حيوانك (SA-4471). ادفع العربون خلال 48 ساعة عشان نثبت الحجز.',
    },
    en: {
      body: 'Al Khair Farm registered your animal (SA-4471). Pay the deposit within 48 hours to keep it.',
    },
  });
  const refunded = setup('animal_cancelled_by_vendor', {
    reservedAnimalId,
    tag: 'SA-4471',
    vendorAr: 'مزرعة الخير',
    vendorEn: 'Al Khair Farm',
    variant: 'refund',
  });
  await refunded.service.execute('event');
  expect(refunded.save.mock.calls[0]?.[0]).toMatchObject({
    ar: {
      body: 'ألغى مزرعة الخير حجز الحيوان (SA-4471). بيرجع لك العربون كامل.',
    },
    en: {
      body: 'Al Khair Farm cancelled animal SA-4471. Your deposit will be refunded in full.',
    },
  });
  const dueSoon = setup('animal_deposit_due_soon', {
    reservedAnimalId,
    tag: 'SA-4471',
    hours: '2',
  });
  await dueSoon.service.execute('event');
  expect(dueSoon.save.mock.calls[0]?.[0]).toMatchObject({
    ar: {
      body: 'باقي ساعتين على مهلة عربون الحيوان (SA-4471). ادفعه عشان ما ينلغي الحجز.',
    },
  });
});
