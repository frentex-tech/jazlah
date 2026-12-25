import type { FeedBuyRequest } from './feed-buy-request.type';
import { feedUnitWordAr } from './feed-unit-word-ar';

/**
 * The request's line as the server writes it in a notice (feed.md §7): «مطلوب 5 طن برسيم»
 * / "Wanted: 5 ton Alfalfa". The English keeps the unit code, as the contract's example.
 */
export function feedBuyRequestTitles(
  request: Pick<FeedBuyRequest, 'quantity' | 'unit' | 'type'>,
): { titleAr: string; titleEn: string } {
  const { quantity, unit, type } = request;
  return {
    titleAr: `مطلوب ${quantity} ${feedUnitWordAr(quantity, unit)} ${type.name.ar}`,
    titleEn: `Wanted: ${quantity} ${unit} ${type.name.en}`,
  };
}
