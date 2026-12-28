import { Inject, Injectable, Optional } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { OperationsSettingsService } from '@modules/settings';
import { VendorDirectory } from '@modules/vendors';
import { ADHA_CALENDAR, type AdhaCalendar } from './adha-calendar.port';
import type { AdhaCalendarSlot } from './adha-calendar-slot.type';
import type { AdhaDayRules } from './adha-day-rules.type';
import { AdhaSlotBookingsService } from './adha-slot-bookings.service';
import { assertAdhaSlotAvailable } from './assert-adha-slot-available';
import type { AvailableDaysRequest } from './available-days-request.type';
import { CapacityService } from './capacity.service';
import type { CheckoutDay } from './checkout-day.type';
import { checkoutDayOf } from './checkout-day-of';
import { computeAdhaCheckoutDays } from './compute-adha-checkout-days';
import { computeCheckoutDays } from './compute-checkout-days';
import type { DayRules } from './day-rules.type';
import type { PickupTerms } from './pickup-terms.type';
import { pickupTermsOf } from './pickup-terms-of';

/**
 * Which days a cart can be fulfilled on (SCH-API-2), the one source of truth for the
 * days route, the cart's fulfilment and placing an order. The interface is frozen:
 * orders, occasions, kitchens and Adha depend on it.
 *
 * - `availableDays`: every day of the booking horizon with whether it can be chosen
 *   (`computeCheckoutDays`), now in Riyadh, the settings as saved, the vendor's
 *   bookings, limits and own week (`CapacityService`).
 * - `assertDayAvailable`: the same decision for one day: DAY_FULL when full,
 *   DAY_NOT_AVAILABLE (`details.reason`) otherwise; answers the day's window.
 * - `pickupTerms`: how the store offers pickup (`pickupTermsOf`, an ASSUMPTION).
 *
 * An Adha request (`orderTypes` holding `adha`, #131, adha contract §4.3, §4.4) is
 * scheduled on the season instead (`AdhaCalendar`, bound by the adha module): its days
 * are the season days (`computeAdhaCheckoutDays`), none without an active season, with
 * each slot's remaining for the vendor (`AdhaSlotBookingsService.vendorBookedOf`), and
 * `assertDayAvailable` checks one slot of the day (`assertAdhaSlotAvailable`). A slot
 * for any other request is ADHA_SLOT_REQUIRED (`notAdhaCart`).
 *
 * The capacity is taken when the order is placed (`CapacityService.reserve`), not here.
 */
@Injectable()
export class SchedulingService {
  constructor(
    private readonly settings: OperationsSettingsService,
    private readonly capacity: CapacityService,
    private readonly vendors: VendorDirectory,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly slotBookings: AdhaSlotBookingsService,
    @Optional()
    @Inject(ADHA_CALENDAR)
    private readonly adha: Pick<AdhaCalendar, 'season'> | null = null,
  ) {}

  async availableDays(request: AvailableDaysRequest): Promise<CheckoutDay[]> {
    if (request.orderTypes.includes('adha')) {
      const rules = await this.adhaRulesFor(request);
      return rules === null ? [] : computeAdhaCheckoutDays(rules);
    }
    return computeCheckoutDays(await this.rulesFor(request));
  }

  /**
   * The day's window when it can be chosen (an Adha request: the slot's); DAY_FULL or
   * DAY_NOT_AVAILABLE otherwise, and an Adha request's refusals (`assertAdhaSlotAvailable`).
   */
  async assertDayAvailable(
    request: AvailableDaysRequest,
    date: CalendarDate,
    slotId: string | null = null,
  ): Promise<CheckoutDay> {
    if (request.orderTypes.includes('adha')) {
      return assertAdhaSlotAvailable(
        await this.adhaRulesFor(request),
        date,
        slotId,
      );
    }
    if (slotId !== null) {
      throw new AppError(ErrorCode.ADHA_SLOT_REQUIRED, {
        details: { reason: 'notAdhaCart' },
      });
    }
    const day = checkoutDayOf(await this.rulesFor(request), date);
    if (day.reason === 'FULL') {
      throw new AppError(ErrorCode.DAY_FULL);
    }
    if (!day.isAvailable) {
      throw new AppError(ErrorCode.DAY_NOT_AVAILABLE, {
        details: { reason: day.reason },
      });
    }
    return day;
  }

  /** How the store offers pickup; NOT_FOUND for an unknown store. */
  async pickupTerms(vendorId: string): Promise<PickupTerms> {
    const [store, settings] = await Promise.all([
      this.vendors.storeOf(vendorId),
      this.settings.current(),
    ]);
    if (store === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return pickupTermsOf(store, settings.deliveryWindow);
  }

  /** A slot of the active season (its times, for the cart's fulfilment); null when none has this id. */
  async adhaSlot(slotId: string): Promise<AdhaCalendarSlot | null> {
    const season = (await this.adha?.season()) ?? null;
    return (
      season?.days
        .flatMap((day) => day.slots)
        .find((slot) => slot.id === slotId) ?? null
    );
  }

  /** The season rules of an Adha request; null without an active season. */
  private async adhaRulesFor(
    request: AvailableDaysRequest,
  ): Promise<AdhaDayRules | null> {
    const season = (await this.adha?.season()) ?? null;
    if (season === null) {
      return null;
    }
    const now = this.clock.now();
    const [settings, booked] = await Promise.all([
      this.settings.current(),
      this.slotBookings.vendorBookedOf(
        request.vendorId,
        season.days.flatMap((day) => day.slots.map((slot) => slot.id)),
      ),
    ]);
    return {
      today: RiyadhCalendar.dateOf(now),
      minuteOfDay: RiyadhCalendar.minuteOfDay(now),
      method: request.method,
      cutoff: settings.cutoffs.adha,
      season,
      booked,
      demand: request.adha ?? { carcasses: 1, lines: [], rescheduling: false },
    };
  }

  private async rulesFor(request: AvailableDaysRequest): Promise<DayRules> {
    const now = this.clock.now();
    const today = RiyadhCalendar.dateOf(now);
    const settings = await this.settings.current();
    const last = RiyadhCalendar.addDays(
      today,
      Math.max(settings.bookingHorizonDays - 1, 0),
    );
    const [bookings, own, vendorWeek, window] = await Promise.all([
      this.capacity.bookingsOf(request.vendorId, today, last),
      this.capacity.dailyLimitsOf(request.vendorId),
      this.capacity.vendorWeekOf(request.vendorId),
      request.method === 'pickup'
        ? this.pickupTerms(request.vendorId).then((terms) => terms.window)
        : Promise.resolve(settings.deliveryWindow),
    ]);
    return {
      today,
      minuteOfDay: RiyadhCalendar.minuteOfDay(now),
      method: request.method,
      orderTypes: request.orderTypes,
      cutoffs: settings.cutoffs,
      bookingHorizonDays: settings.bookingHorizonDays,
      closedDays: settings.closedDays,
      window,
      bookings,
      vendorWeek,
      defaultOrdersLimit:
        own.ordersPerDay ?? settings.defaultCapacity.ordersPerDay,
      carcasses: request.carcasses ?? 0,
      dailyCarcassesLimit:
        own.carcassesPerDay ?? settings.defaultCapacity.carcassesPerDay,
    };
  }
}
