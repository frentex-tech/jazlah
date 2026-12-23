import type { LocalizedText } from '@common/i18n/localized-text.type';

/** An occasion kind (wedding, aqiqah…), seeded by the migration; not edited in this part. */
export type OccasionType = Readonly<{
  id: string;
  code: string;
  name: LocalizedText;
  description: LocalizedText;
  /** Null when the type has no picture. */
  imageUrl: string | null;
  sortOrder: number;
}>;
