import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A store's name and logo file, as the vendors module gives them. */
export type StoryVendorCard = Readonly<{
  name: LocalizedText;
  /** Null when the store has no logo. */
  logoMediaId: string | null;
}>;
