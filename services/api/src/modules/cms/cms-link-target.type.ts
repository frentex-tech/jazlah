import type { LocalizedText } from '@common/i18n/localized-text.type';

/** Something a banner's or pop-up's link can open, as the link picker lists it. */
export type CmsLinkTarget = Readonly<{
  id: string;
  name: LocalizedText;
  /** A product's store; null for a category or a store. */
  vendorName: LocalizedText | null;
}>;
