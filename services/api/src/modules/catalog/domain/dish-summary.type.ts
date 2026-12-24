import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { Money } from '@common/money/money';

/** A dish as other modules see it (KIT-API-1): kitchens name the dishes they cook with it; cooking jobs keep its servings and cost (KIT-API-2). */
export type DishSummary = Readonly<{
  id: string;
  name: LocalizedText;
  servesPeople: number;
  isActive: boolean;
  /** What one unit costs JAZLA; for reports only. */
  cost: Money;
}>;
