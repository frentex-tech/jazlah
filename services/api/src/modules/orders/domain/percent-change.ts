/**
 * The change from `previous` to `current` in percent, rounded to one decimal; null when
 * either is null or `previous` is 0 (no base to compare with).
 */
export function percentChange(
  current: number | null,
  previous: number | null,
): number | null {
  if (current === null || previous === null || previous === 0) {
    return null;
  }
  return Math.round(((current - previous) / previous) * 1000) / 10;
}
