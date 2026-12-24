import type { CheckoutDay } from '@modules/scheduling';
import type { RescheduleDayListResponseDto } from './dto/reschedule-day-list-response.dto';

/** The days a delivery (or a cooking job, kitchens.md §5.7) may move to, as the response. */
export function toRescheduleDayListResponse(
  days: readonly CheckoutDay[],
): RescheduleDayListResponseDto {
  return {
    items: days.map((day) => ({
      ...day,
      slots: day.slots === null ? null : day.slots.map((slot) => ({ ...slot })),
    })),
  };
}
