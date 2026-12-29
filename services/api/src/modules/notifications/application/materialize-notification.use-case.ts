import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { OutboxStore } from '@infra/database/outbox-store';
import { UsersService } from '@modules/users';
import {
  NOTIFICATION_DELIVERIES,
  type NotificationDeliveryRepository,
} from '../domain/ports/notification-delivery.repository.port';
import { NOTIFICATION_KINDS } from '../domain/notification-kinds.constants';
import { notificationTargetOf } from '../domain/notification-target-of';
import { criticalNotification } from '../domain/critical-notification';
import { fillNotificationCopy } from '../domain/fill-notification-copy';
import { hoursText } from '../domain/hours-text';
import { NOTIFICATION_VARIANTS } from '../domain/notification-variants.constants';
import { AR_TEMPLATES, AR_VARIANTS } from '../templates/ar';
import { EN_TEMPLATES, EN_VARIANTS } from '../templates/en';
import { VISIT_REFUND_NOTES } from '../templates/visit-refund-notes.constants';
@Injectable()
export class MaterializeNotificationUseCase {
  private readonly logger = new Logger(MaterializeNotificationUseCase.name);
  constructor(
    @Inject(NOTIFICATION_DELIVERIES)
    private readonly deliveries: NotificationDeliveryRepository,
    private readonly transactions: TransactionRunner,
    private readonly outbox: OutboxStore,
    private readonly users: UsersService,
  ) {}
  async execute(eventId: string): Promise<void> {
    await this.transactions.run(async () => {
      const event = await this.outbox.find(eventId);
      if (
        event === null ||
        event.processedAt !== null ||
        event.topic !== 'notifications.transactional'
      )
        return;
      const parsed = z
        .object({
          userId: z.uuid(),
          kind: z.enum(NOTIFICATION_KINDS),
          // The values a template's `{key}` names (courier_assigned, delivery_rescheduled, the occasion, feed and visit kinds).
          courierName: z.string().max(100).optional(),
          date: z.iso.date().optional(),
          number: z.string().max(20).optional(),
          expiresAt: z.iso.datetime().optional(),
          dueAt: z.iso.datetime().optional(),
          windowStart: z.iso.time({ precision: -1 }).optional(),
          windowEnd: z.iso.time({ precision: -1 }).optional(),
          // Producers cap reasons in code points (500 emoji are 1000 UTF-16 units): never drop one.
          reason: z.string().max(2000).optional(),
          // A feed listing's title (≤ 80 code points, so ≤ 160 UTF-16 units); a post's or a buy request's built AR/EN titles (feed.md §7, moderation.md §9).
          title: z.string().max(160).optional(),
          titleAr: z.string().max(400).optional(),
          titleEn: z.string().max(400).optional(),
          // A feed buy request's notice: the seller's conversation it opens (#998).
          conversationId: z.uuid().optional(),
          // A reserved animal's notice (animals.md §7): its tag, its vendor's names, the hours left, and which copy.
          tag: z.string().max(32).optional(),
          vendorAr: z.string().max(200).optional(),
          vendorEn: z.string().max(200).optional(),
          hours: z.coerce.number().int().min(1).max(10_000).optional(),
          variant: z.enum(NOTIFICATION_VARIANTS).optional(),
          // A visit notice (visits.md §7.1): the vendor's names, the slot's start, whether the fee is refunded.
          vendorNameAr: z.string().max(200).optional(),
          vendorNameEn: z.string().max(200).optional(),
          start: z.iso.time({ precision: -1 }).optional(),
          refund: z.enum(['full', 'none']).optional(),
        })
        .and(
          z.union([
            z.object({ orderId: z.uuid() }),
            z.object({ charitySacrificeId: z.uuid() }),
            z.object({ occasionRequestId: z.uuid() }),
            z.object({ feedListingId: z.uuid() }),
            z.object({ feedBuyRequestId: z.uuid() }),
            z.object({ feedSellerApplicationId: z.uuid() }),
            z.object({ feedUserId: z.uuid() }),
            z.object({ reservedAnimalId: z.uuid() }),
            z.object({ visitBookingId: z.uuid() }),
          ]),
        )
        // `notifications_feed_user_id_check`: the feed home target is the recipient.
        .refine((p) => !('feedUserId' in p) || p.feedUserId === p.userId)
        .safeParse(event.payload);
      if (!parsed.success) {
        this.logger.error(
          { eventId, reason: 'invalid-event' },
          'Notification event rejected',
        );
        await this.outbox.complete(eventId);
        return;
      }
      const {
        userId,
        kind,
        courierName,
        date,
        number,
        expiresAt,
        dueAt,
        windowStart,
        windowEnd,
        reason,
        title,
        titleAr,
        titleEn,
        tag,
        vendorAr,
        vendorEn,
        hours,
        variant,
        vendorNameAr,
        vendorNameEn,
        start,
        refund,
      } = parsed.data;
      const params = (language: 'ar' | 'en') => {
        const postTitle =
          language === 'en' ? (titleEn ?? title) : (titleAr ?? title);
        const vendorName = language === 'en' ? vendorEn : vendorAr;
        return {
          ...(courierName === undefined ? {} : { courierName }),
          ...(date === undefined
            ? {}
            : { date: RiyadhCalendar.longDayOf(date, language) }),
          ...(number === undefined ? {} : { number }),
          ...(reason === undefined ? {} : { reason }),
          ...(expiresAt === undefined
            ? {}
            : { expiresAt: riyadhMoment(new Date(expiresAt), language) }),
          ...(dueAt === undefined
            ? {}
            : { dueAt: riyadhMoment(new Date(dueAt), language) }),
          ...(windowStart === undefined ? {} : { windowStart }),
          ...(windowEnd === undefined ? {} : { windowEnd }),
          ...(postTitle === undefined ? {} : { title: postTitle }),
          ...(titleAr === undefined ? {} : { titleAr }),
          ...(titleEn === undefined ? {} : { titleEn }),
          ...(tag === undefined ? {} : { tag }),
          ...(vendorName === undefined ? {} : { vendor: vendorName }),
          ...(hours === undefined ? {} : { hours: hoursText(hours, language) }),
          ...(vendorNameAr === undefined || vendorNameEn === undefined
            ? {}
            : {
                vendorName: language === 'en' ? vendorNameEn : vendorNameAr,
              }),
          ...(start === undefined
            ? {}
            : { time: RiyadhCalendar.clockTimeOf(start, language) }),
          ...(refund === undefined
            ? {}
            : {
                refundNote:
                  refund === 'full' ? VISIT_REFUND_NOTES[language] : '',
              }),
        };
      };
      const target = notificationTargetOf({
        orderId: null,
        charitySacrificeId: null,
        campaignId: null,
        occasionRequestId: null,
        feedListingId: null,
        feedBuyRequestId: null,
        feedSellerApplicationId: null,
        feedUserId: null,
        reservedAnimalId: null,
        visitBookingId: null,
        ...parsed.data,
      });
      const user = await this.users.lockForWrite(userId);
      if ((await this.outbox.find(eventId))?.processedAt != null) return;
      if (user !== null && user.disabledAt === null) {
        await this.deliveries.save({
          eventId,
          userId,
          target,
          kind,
          ar: fillNotificationCopy(
            (variant && AR_VARIANTS[kind]?.[variant]) || AR_TEMPLATES[kind],
            params('ar'),
          ),
          en: fillNotificationCopy(
            (variant && EN_VARIANTS[kind]?.[variant]) || EN_TEMPLATES[kind],
            params('en'),
          ),
          sms: criticalNotification(kind),
        });
      }
      await this.outbox.complete(eventId);
    });
  }
}

/** `الأربعاء 6 يناير 14:00`: the Riyadh day and time a quote runs out or a balance falls due. */
function riyadhMoment(at: Date, language: 'ar' | 'en'): string {
  const day = RiyadhCalendar.longDayOf(RiyadhCalendar.dateOf(at), language);
  return `${day} ${RiyadhCalendar.timeOfDayOf(at)}`;
}
