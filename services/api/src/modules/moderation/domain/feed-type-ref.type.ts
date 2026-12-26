import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A feed type as a post or application shows it (feed.md §3.1). */
export type FeedTypeRef = Readonly<{
  id: string;
  code: string;
  name: LocalizedText;
}>;
