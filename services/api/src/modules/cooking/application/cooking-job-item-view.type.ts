import type { LocalizedText } from '@common/i18n/localized-text.type';

/** One cooked line as the admin and the kitchen read it: a dish × quantity. */
export type CookingJobItemView = Readonly<{
  dish: Readonly<{ id: string; name: LocalizedText }>;
  quantity: number;
  servings: number;
  notes: string | null;
}>;
