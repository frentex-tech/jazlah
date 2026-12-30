import type { LocalizedText } from '@common/i18n/localized-text.type';

type Named = Readonly<{ id: string; name: LocalizedText }>;

/** A line's names and picture as they were at `POST` (column `snapshot`). */
export type OccasionLineNames = Readonly<{
  name: LocalizedText;
  imageUrl: string | null;
  size: Readonly<{
    id: string;
    approxWeightGrams: number;
    tag: LocalizedText | null;
  }>;
  cutting: Named | null;
  exclusions: readonly Named[];
  /** Null without a cook option. */
  cookDish: Named | null;
  /**
   * The linked reserved animal this line sells, added by the admin quote at its agreed
   * price (animals.md §4.4, P5U2-1); absent on the customer's own lines.
   */
  reservedAnimalId?: string;
}>;
