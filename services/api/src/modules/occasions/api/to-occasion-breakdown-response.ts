import type { OccasionBreakdownEntry } from '../domain/occasion-breakdown-entry.type';
import type { OccasionBreakdownEntryResponseDto } from './dto/occasion-breakdown-entry-response.dto';

/** A price breakdown («ملخص السعر») in halalas. */
export function toOccasionBreakdownResponse(
  breakdown: readonly OccasionBreakdownEntry[],
): OccasionBreakdownEntryResponseDto[] {
  return breakdown.map((entry) => ({
    kind: entry.kind,
    label: entry.label,
    amountHalalas: entry.amount.halalas,
  }));
}
