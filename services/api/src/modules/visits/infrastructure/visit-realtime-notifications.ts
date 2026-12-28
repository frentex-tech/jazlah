import { Inject, Injectable } from '@nestjs/common';
import { OnDomainEvent } from '@infra/event-bus/on-domain-event.decorator';
import { REALTIME_EVENTS } from '@infra/realtime/realtime.constants';
import type { Realtime } from '@infra/realtime/realtime.port';
import { REALTIME } from '@infra/realtime/realtime.token';
import { FeatureFlagsService } from '@modules/settings';
import { VisitBookedEvent } from '../domain/events/visit-booked.event';
import { VisitBookingCancelledEvent } from '../domain/events/visit-booking-cancelled.event';
import { toVisitTimeOfDay } from '../domain/to-visit-time-of-day';

/**
 * A committed booking or cancel to the vendor's dashboard (visits.md §6), room
 * `vendor:{vendorId}`, only while `visits` is on. The payload is a hint: the dashboard
 * re-reads over HTTP. Nothing goes to customers on the socket.
 */
@Injectable()
export class VisitRealtimeNotifications {
  constructor(
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
    @Inject(FeatureFlagsService)
    private readonly features: Pick<FeatureFlagsService, 'isEnabled'>,
  ) {}

  @OnDomainEvent(VisitBookedEvent)
  async onBooked(event: VisitBookedEvent): Promise<void> {
    if (!(await this.features.isEnabled('visits'))) return;
    this.realtime.emitTo(
      `vendor:${event.vendorId}`,
      REALTIME_EVENTS.visitBooked,
      { ...this.payloadOf(event), status: 'booked' },
    );
  }

  @OnDomainEvent(VisitBookingCancelledEvent)
  async onCancelled(event: VisitBookingCancelledEvent): Promise<void> {
    if (!(await this.features.isEnabled('visits'))) return;
    this.realtime.emitTo(
      `vendor:${event.vendorId}`,
      REALTIME_EVENTS.visitCancelled,
      {
        ...this.payloadOf(event),
        status: 'cancelled',
        cancelledBy: event.cancelledBy,
      },
    );
  }

  private payloadOf(event: VisitBookedEvent | VisitBookingCancelledEvent) {
    return {
      bookingId: event.bookingId,
      vendorId: event.vendorId,
      date: event.date,
      start: toVisitTimeOfDay(event.startMinute),
      end: toVisitTimeOfDay(event.endMinute),
      visitors: event.visitors,
    };
  }
}
