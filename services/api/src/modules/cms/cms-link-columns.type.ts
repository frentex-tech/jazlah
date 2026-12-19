import type { CMS_LINK_KINDS } from './cms-link-kinds.constants';

/** A banner's or pop-up's link as stored: all null when it opens nothing. */
export type CmsLinkColumns = Readonly<{
  linkKind: (typeof CMS_LINK_KINDS)[number] | null;
  linkId: string | null;
  linkUrl: string | null;
}>;
