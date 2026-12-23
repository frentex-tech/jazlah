import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { OccasionRequest } from '../domain/occasion-request.type';

/** The delivery city as the customer wrote it, the same text in both languages; null for pickup or without a city. */
export function toOccasionCity(
  request: Pick<OccasionRequest, 'address'>,
): LocalizedText | null {
  const city = request.address?.city ?? null;
  return city === null ? null : { ar: city, en: city };
}
