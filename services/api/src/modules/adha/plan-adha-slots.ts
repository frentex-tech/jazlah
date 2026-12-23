import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { AdhaSeasonRow } from './adha-season-row.type';
import type { AdhaSlotPlan } from './adha-slot-plan.type';
import type { ReplaceAdhaSeasonDto } from './dto/replace-adha-season.dto';
import { toCalendarDate } from './to-calendar-date';
import { toTimeOfDay } from './to-time-of-day';

/** Matches the saved slots to the sent ones by (date, start), the slot identity (contract §2.2). */
export function planAdhaSlots(
  saved: AdhaSeasonRow | null,
  sent: ReplaceAdhaSeasonDto,
): AdhaSlotPlan {
  const sentCapacity = new Map(
    sent.days.flatMap((day) =>
      day.slots.map(
        (slot) =>
          [
            `${day.date} ${RiyadhCalendar.minutesOf(slot.start)}`,
            slot.capacity,
          ] as const,
      ),
    ),
  );
  const kept: AdhaSlotPlan['kept'][number][] = [];
  const dropped: AdhaSlotPlan['dropped'][number][] = [];
  for (const day of saved?.days ?? []) {
    const date = toCalendarDate(day.date);
    for (const slot of day.slots) {
      const capacity = sentCapacity.get(`${date} ${slot.startMinute}`);
      const planned = {
        id: slot.id,
        date,
        start: toTimeOfDay(slot.startMinute),
      };
      if (capacity === undefined)
        dropped.push({ ...planned, capacity: slot.capacity });
      else kept.push({ ...planned, capacity });
    }
  }
  return { kept, dropped };
}
