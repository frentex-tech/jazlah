import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { mapVisitWeek } from '../domain/map-visit-week';
import { toVisitTimeOfDay } from '../domain/to-visit-time-of-day';
import type { VendorVisitConfig } from '../domain/vendor-visit-config.type';
import type { VisitOverride } from '../domain/visit-override.type';
import type { VisitSettings } from '../domain/visit-settings.type';
import type { VisitSlot } from '../domain/visit-slot.type';
import type { VisitWeekSlots } from '../domain/visit-week-slots.type';
import { VISIT_WEEKDAYS } from '../domain/visit-weekdays.constants';
import type { VisitWeekday } from '../domain/visit-weekday.type';
import { VISIT_SLOTS_SCHEMA } from './visit-slots.schema';
import { VISIT_WEEK_SLOTS_SCHEMA } from './visit-week-slots.schema';

type SlotJson = { start: string; end: string; capacity: number };

/** Rows of the visit tables and vendor visit columns ↔ the domain: slots are `HH:mm` in jsonb, minutes in the domain. */
export class VisitScheduleMapper {
  /** The vendor columns VendorVisitConfig is read from. */
  static readonly VENDOR_SELECT = {
    id: true,
    status: true,
    visitsEnabled: true,
    visitFeeHalalas: true,
    feeCreditAvailable: true,
    farmLatitude: true,
    farmLongitude: true,
    farmAddress: true,
    farmInstructionsAr: true,
    farmInstructionsEn: true,
  } as const;

  static toConfig(row: {
    id: string;
    status: string;
    visitsEnabled: boolean;
    visitFeeHalalas: number;
    feeCreditAvailable: boolean;
    farmLatitude: number | null;
    farmLongitude: number | null;
    farmAddress: string | null;
    farmInstructionsAr: string | null;
    farmInstructionsEn: string | null;
  }): VendorVisitConfig {
    return {
      vendorId: row.id,
      visitsEnabled: row.visitsEnabled,
      visitFeeHalalas: row.visitFeeHalalas,
      feeCreditAvailable: row.feeCreditAvailable,
      farm:
        row.farmLatitude === null || row.farmLongitude === null
          ? null
          : {
              latitude: row.farmLatitude,
              longitude: row.farmLongitude,
              address: row.farmAddress,
              instructions:
                row.farmInstructionsAr === null &&
                row.farmInstructionsEn === null
                  ? null
                  : { ar: row.farmInstructionsAr, en: row.farmInstructionsEn },
            },
      active: row.status === 'active',
    };
  }

  static toSettings(row: {
    defaultSlots: unknown;
    maxVisitorsPerBooking: number;
    bookingHorizonDays: number;
    minLeadMinutes: number;
    depositPayHours: number;
  }): VisitSettings {
    const week = VISIT_WEEK_SLOTS_SCHEMA.parse(row.defaultSlots);
    return {
      defaultSlots: mapVisitWeek((weekday) => toSlots(week[weekday])),
      maxVisitorsPerBooking: row.maxVisitorsPerBooking,
      bookingHorizonDays: row.bookingHorizonDays,
      minLeadMinutes: row.minLeadMinutes,
      depositPayHours: row.depositPayHours,
    };
  }

  static toOverride(row: {
    weekday: string | null;
    date: Date | null;
    closed: boolean;
    slots: unknown;
  }): VisitOverride {
    const slots = toSlots(VISIT_SLOTS_SCHEMA.parse(row.slots));
    if (row.date !== null)
      return {
        weekday: null,
        date: VisitScheduleMapper.toCalendarDate(row.date),
        closed: row.closed,
        slots,
      };
    const weekday = VISIT_WEEKDAYS.find((day) => day === row.weekday);
    if (weekday === undefined)
      throw new RangeError(`Not a visit weekday: ${String(row.weekday)}`);
    return { weekday, date: null, closed: row.closed, slots };
  }

  static toSlotsJson(slots: readonly VisitSlot[]): SlotJson[] {
    return slots.map((slot) => ({
      start: toVisitTimeOfDay(slot.startMinute),
      end: toVisitTimeOfDay(slot.endMinute),
      capacity: slot.capacity,
    }));
  }

  static toWeekJson(week: VisitWeekSlots): Record<VisitWeekday, SlotJson[]> {
    return mapVisitWeek((weekday) =>
      VisitScheduleMapper.toSlotsJson(week[weekday]),
    );
  }

  /** A `date` column value for a Riyadh day. */
  static toDateColumn(date: string): Date {
    return new Date(`${date}T00:00:00.000Z`);
  }

  /** A `date` column value as the Riyadh day it holds. */
  static toCalendarDate(value: Date): string {
    return value.toISOString().slice(0, 10);
  }
}

function toSlots(rows: readonly SlotJson[]): VisitSlot[] {
  return rows.map((row) => ({
    startMinute: RiyadhCalendar.minutesOf(row.start),
    endMinute: RiyadhCalendar.minutesOf(row.end),
    capacity: row.capacity,
  }));
}
