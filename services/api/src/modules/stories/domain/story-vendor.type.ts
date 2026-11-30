import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A story's store as the apps show it. */
export type StoryVendor = Readonly<{
  id: string;
  name: LocalizedText;
  /** Null when the store has no logo. */
  logoUrl: string | null;
}>;
