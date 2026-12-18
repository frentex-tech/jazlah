import type { CharitySacrifice } from './charity-sacrifice.type';

/** What makes a new open sacrifice. */
export type NewCharitySacrifice = Pick<
  CharitySacrifice,
  'animal' | 'totalShares' | 'pricePerShare'
>;
