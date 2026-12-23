import type { LocalizedText } from '@common/i18n/localized-text.type';

/** The dish a `cooked` product is (KIT-API-1): its name and how many one unit serves. */
export type ProductDish = Readonly<{
  id: string;
  name: LocalizedText;
  servesPeople: number;
}>;
