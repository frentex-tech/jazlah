import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { NewOccasionRequestLine } from '../domain/new-occasion-request-line.type';

/** A request's lines on one line: «2 × خروف نعيمي، 1 × حري» / `2 × Naemi lamb, 1 × Harri`. */
export function toOccasionSummary(
  lines: readonly Pick<NewOccasionRequestLine, 'quantity' | 'names'>[],
): LocalizedText {
  return {
    ar: lines.map((l) => `${l.quantity} × ${l.names.name.ar}`).join('، '),
    en: lines.map((l) => `${l.quantity} × ${l.names.name.en}`).join(', '),
  };
}
