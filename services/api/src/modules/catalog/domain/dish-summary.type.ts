import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A dish as other modules see it (KIT-API-1): kitchens name the dishes they cook with it. */
export type DishSummary = Readonly<{
  id: string;
  name: LocalizedText;
  servesPeople: number;
  isActive: boolean;
}>;
