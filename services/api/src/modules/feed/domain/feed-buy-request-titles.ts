import type { FeedBuyRequest } from './feed-buy-request.type';
import { feedUnitWordAr } from './feed-unit-word-ar';
import { FEED_UNIT_WORDS_EN } from './feed-unit-words-en.constants';

/**
 * The request's line as the server writes it in a notice (feed.md §7): «مطلوب 5 طن برسيم»
 * / "Wanted: 5 tons of alfalfa", the English as the app's card (plural unit, lower-case type).
 */
export function feedBuyRequestTitles(
  request: Pick<FeedBuyRequest, 'quantity' | 'unit' | 'type'>,
): { titleAr: string; titleEn: string } {
  const { quantity, unit, type } = request;
  const words = FEED_UNIT_WORDS_EN[unit];
  return {
    titleAr: `مطلوب ${quantity} ${feedUnitWordAr(quantity, unit)} ${type.name.ar}`,
    titleEn: `Wanted: ${quantity} ${quantity === 1 ? words.one : words.other} of ${type.name.en.toLowerCase()}`,
  };
}
