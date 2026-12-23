import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { Money } from '@common/money/money';

/** A dish kitchens cook (KIT-API-1): a catalog list admins keep. */
export type Dish = Readonly<{
  id: string;
  name: LocalizedText;
  /** How many people one unit serves, 1 to 200. */
  servesPeople: number;
  /** What one unit costs JAZLA; for reports only. */
  cost: Money;
  isActive: boolean;
  createdAt: Date;
}>;
