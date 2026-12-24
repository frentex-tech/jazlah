import type { OrderTimelineEntry } from '../domain/order-timeline-entry.type';
import type { OrderTimelineEntryResponseDto } from './dto/order-timeline-entry-response.dto';
import { orderTimelineLabel } from './order-timeline-labels';

/** A timeline entry as the admin order detail sends it, labelled in both languages. */
export function toOrderTimelineResponse(
  entry: OrderTimelineEntry,
): OrderTimelineEntryResponseDto {
  return {
    at: entry.at,
    kind: entry.kind,
    labelAr: orderTimelineLabel(entry, 'ar'),
    labelEn: orderTimelineLabel(entry, 'en'),
    amountHalalas: entry.amount?.halalas ?? null,
    actorName: entry.actorName,
    occasionPart: entry.occasionPart ?? null,
  };
}
