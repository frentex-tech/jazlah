import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { VisitSlot } from '../domain/visit-slot.type';
import type { VisitSlotDto } from './dto/visit-slot.dto';

/** A validated slot of a write as the domain reads it (minutes since Riyadh midnight). */
export function toVisitSlot(slot: VisitSlotDto): VisitSlot {
  return {
    startMinute: RiyadhCalendar.minutesOf(slot.start),
    endMinute: RiyadhCalendar.minutesOf(slot.end),
    capacity: slot.capacity,
  };
}
