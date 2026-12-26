import type { FeedUnit } from './feed-unit.type';

/** The English unit words a server-written text uses after a number: `one` for 1, `other` otherwise (as the app's plurals). */
export const FEED_UNIT_WORDS_EN: Readonly<
  Record<FeedUnit, { one: string; other: string }>
> = {
  bale: { one: 'bale', other: 'bales' },
  bag: { one: 'bag', other: 'bags' },
  ton: { one: 'ton', other: 'tons' },
  kg: { one: 'kg', other: 'kg' },
};
