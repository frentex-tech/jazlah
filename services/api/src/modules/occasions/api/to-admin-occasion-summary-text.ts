import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { OccasionRequestLine } from '../domain/occasion-request-line.type';

/** The lines in short, as the queue and the detail head show them: `8 × حري، 2 × نعيمي`. */
export function toAdminOccasionSummaryText(
  lines: readonly OccasionRequestLine[],
): LocalizedText {
  const of = (language: 'ar' | 'en') =>
    lines.map((line) => `${line.quantity} × ${line.names.name[language]}`);
  return { ar: of('ar').join('، '), en: of('en').join(', ') };
}
