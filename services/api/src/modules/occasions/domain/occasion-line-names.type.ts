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
  /** Null without a cook option (#126). */
  cookDish: Named | null;
}>;
