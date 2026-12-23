import type { OccasionFulfilment } from './occasion-fulfilment.type';

/**
 * The index of the first line with a cook dish when the request is collected (a cooked
 * dish is delivered only): `FULFILMENT_NOT_SUPPORTED` with `details.lineIndex`, checked
 * before `COOK_OPTION_INVALID`. Null when every line fits.
 */
export function findPickupCookLine(
  lines: readonly Readonly<{ cookDishId: string | null }>[],
  fulfilment: OccasionFulfilment,
): number | null {
  if (fulfilment !== 'pickup') return null;
  const index = lines.findIndex((line) => line.cookDishId !== null);
  return index === -1 ? null : index;
}
