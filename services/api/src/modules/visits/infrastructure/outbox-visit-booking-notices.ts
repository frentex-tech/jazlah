import { Inject, Injectable } from '@nestjs/common';
import type { LocalizedText } from '@common/i18n/localized-text.type';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { FeatureFlagsService } from '@modules/settings';
import type { VisitBookingNotices } from '../domain/ports/visit-booking-notices.port';
import { toVisitTimeOfDay } from '../domain/to-visit-time-of-day';
import type { VisitBooking } from '../domain/visit-booking.type';

const TOPIC = 'notifications.transactional';

/**
 * `VisitBookingNotices` on the notifications outbox, payload `{userId, visitBookingId,
 * kind, vendorNameAr, vendorNameEn, date, start}` (+ `refund` for a vendor cancel), keyed
 * once per booking and kind. Nothing is written while the `visits` flag is off (§1).
 */
@Injectable()
export class OutboxVisitBookingNotices implements VisitBookingNotices {
  constructor(
    @Inject(OutboxWriter) private readonly outbox: Pick<OutboxWriter, 'write'>,
    @Inject(FeatureFlagsService)
    private readonly features: Pick<FeatureFlagsService, 'isEnabled'>,
  ) {}

  booked(booking: VisitBooking, vendorName: LocalizedText): Promise<void> {
    return this.write('visit-booked', 'visit_booked', booking, vendorName);
  }

  cancelledByVendor(
    booking: VisitBooking,
    vendorName: LocalizedText,
  ): Promise<void> {
    return this.write(
      'visit-cancelled-by-vendor',
      'visit_cancelled_by_vendor',
      booking,
      vendorName,
      { refund: (booking.refundHalalas ?? 0) > 0 ? 'full' : 'none' },
    );
  }

  reminder24h(booking: VisitBooking, vendorName: LocalizedText): Promise<void> {
    return this.write(
      'visit-reminder-24h',
      'visit_reminder_24h',
      booking,
      vendorName,
    );
  }

  reminder2h(booking: VisitBooking, vendorName: LocalizedText): Promise<void> {
    return this.write(
      'visit-reminder-2h',
      'visit_reminder_2h',
      booking,
      vendorName,
    );
  }

  private async write(
    keyPrefix: string,
    kind: string,
    booking: VisitBooking,
    vendorName: LocalizedText,
    extra: Readonly<Record<string, string>> = {},
  ): Promise<void> {
    if (!(await this.features.isEnabled('visits'))) return;
    await this.outbox.write(`${keyPrefix}:${booking.id}`, TOPIC, {
      userId: booking.userId,
      visitBookingId: booking.id,
      kind,
      vendorNameAr: vendorName.ar,
      vendorNameEn: vendorName.en,
      date: booking.date,
      start: toVisitTimeOfDay(booking.startMinute),
      ...extra,
    });
  }
}
