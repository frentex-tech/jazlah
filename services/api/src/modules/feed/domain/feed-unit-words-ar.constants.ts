import type { FeedUnit } from './feed-unit.type';

/**
 * The Arabic unit words a server-written text uses after a number in digits: `few` for
 * 3 to 10, `one` otherwise (Saudi usage: «3 أكياس», «200 كيس», «1 بالة»). Tons and
 * kilograms keep one word («5 طن», feed.md §3.5).
 */
export const FEED_UNIT_WORDS_AR: Readonly<
  Record<FeedUnit, { one: string; few: string }>
> = {
  bale: { one: 'بالة', few: 'بالات' },
  bag: { one: 'كيس', few: 'أكياس' },
  ton: { one: 'طن', few: 'طن' },
  kg: { one: 'كجم', few: 'كجم' },
};
