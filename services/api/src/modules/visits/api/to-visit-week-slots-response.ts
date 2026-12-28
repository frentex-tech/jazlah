import { mapVisitWeek } from '../domain/map-visit-week';
import type { VisitWeekSlots } from '../domain/visit-week-slots.type';
import type { VisitWeekSlotsResponseDto } from './dto/visit-week-slots-response.dto';
import { toVisitSlotResponse } from './to-visit-slot-response';

export function toVisitWeekSlotsResponse(
  week: VisitWeekSlots,
): VisitWeekSlotsResponseDto {
  return mapVisitWeek((weekday) => week[weekday].map(toVisitSlotResponse));
}
