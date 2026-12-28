import { toVisitTimeOfDay } from '../domain/to-visit-time-of-day';
import type { VisitSlot } from '../domain/visit-slot.type';
import type { VisitSlotResponseDto } from './dto/visit-slot-response.dto';

export function toVisitSlotResponse(slot: VisitSlot): VisitSlotResponseDto {
  return {
    start: toVisitTimeOfDay(slot.startMinute),
    end: toVisitTimeOfDay(slot.endMinute),
    capacity: slot.capacity,
  };
}
