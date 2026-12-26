import type { FeedUnit } from './feed-unit.type';
import { FEED_UNIT_WORDS_AR } from './feed-unit-words-ar.constants';

/** The Arabic word for `unit` after `quantity` written in digits (FEED_UNIT_WORDS_AR). */
export function feedUnitWordAr(quantity: number, unit: FeedUnit): string {
  const words = FEED_UNIT_WORDS_AR[unit];
  return quantity >= 3 && quantity <= 10 ? words.few : words.one;
}
