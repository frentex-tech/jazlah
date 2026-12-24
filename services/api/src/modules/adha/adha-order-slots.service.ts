import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { OrderAdhaSlots, OrderAdhaTerms } from '@modules/orders';
import { adhaCancelUntilOf } from './adha-cancel-until-of';
import { toCalendarDate } from './to-calendar-date';
import { toTimeOfDay } from './to-time-of-day';

/**
 * The orders module's `OrderAdhaSlots` (ADH-API-1 #131, contract §4.6): an order's slot
 * (tables `adha_slots`, `adha_days`, `adha_seasons`) with its window and the customer's
 * cancel deadline: the order's fixed hours (QA ADH-F4), else the season's
 * `cancelUntilHoursBefore` as saved now. The window is
 * the slot's (`HH:mm`), never the order's (a pickup order may store none).
 */
@Injectable()
export class AdhaOrderSlotsService implements OrderAdhaSlots {
  constructor(private readonly db: DbContext) {}

  async termsOf(
    slotId: string,
    cancelHoursBefore: number | null,
  ): Promise<OrderAdhaTerms | null> {
    let slot;
    try {
      slot = await this.db.client.adhaSlot.findUnique({
        where: { id: slotId },
        select: {
          startMinute: true,
          endMinute: true,
          day: {
            select: {
              date: true,
              season: { select: { cancelUntilHoursBefore: true } },
            },
          },
        },
      });
    } catch (error) {
      mapPrismaError(error);
    }
    if (slot === null) return null;
    const hours = cancelHoursBefore ?? slot.day.season.cancelUntilHoursBefore;
    return {
      slotId,
      slotStart: toTimeOfDay(slot.startMinute),
      slotEnd: toTimeOfDay(slot.endMinute),
      cancelUntil: adhaCancelUntilOf(
        toCalendarDate(slot.day.date),
        slot.startMinute,
        hours,
      ),
      cancelHoursBefore: hours,
    };
  }
}
