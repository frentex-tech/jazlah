/**
 * A commission in basis points as a percent, up to two decimals, no trailing zeros:
 * `1250` → `12.5%`, `1000` → `10%`. An integer over 100 prints exactly (division is
 * correctly rounded, and the shortest form of the nearest double is the decimal itself).
 */
export function formatCommissionPercent(basisPoints: number): string {
  return `${basisPoints / 100}%`;
}
