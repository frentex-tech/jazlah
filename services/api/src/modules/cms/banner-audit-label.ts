import type { BannerRow } from './banner-row.type';

/** A banner's name in the audit log: where it links, or «بانر #<order>» when it links nowhere. */
export function bannerAuditLabel(row: BannerRow): string {
  if (row.linkKind === null) return `بانر #${row.sortOrder}`;
  return `${row.linkKind}:${row.linkId ?? row.linkUrl ?? ''}`;
}
