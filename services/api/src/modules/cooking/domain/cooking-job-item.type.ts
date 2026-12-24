import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { Money } from '@common/money/money';

/** A cooked line of the job's order, with its dish as it was when the job was made. */
export type CookingJobItem = Readonly<{
  orderItemId: string;
  dishId: string;
  /** The dish's name as ordered. */
  dishName: LocalizedText;
  quantity: number;
  /** The dish's servings × quantity. */
  servings: number;
  /** The dish's cost × quantity, for reports only. */
  dishCost: Money;
  /** The line's customer note; null for none. */
  notes: string | null;
}>;
