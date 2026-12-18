import type { CharitySacrifice } from './charity-sacrifice.type';

/** Shares still on sale: none unless open; otherwise those neither paid nor held. */
export function remainingShares(
  sacrifice: Pick<CharitySacrifice, 'status' | 'totalShares' | 'takenShares'>,
): number {
  return sacrifice.status === 'open'
    ? Math.max(0, sacrifice.totalShares - sacrifice.takenShares)
    : 0;
}
