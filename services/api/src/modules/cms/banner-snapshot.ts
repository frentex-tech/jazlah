import type { AuditSnapshot } from '@infra/audit/audit-snapshot.type';
import type { BannerRow } from './banner-row.type';

/** A banner's fields for its audit entry. */
export function bannerSnapshot(row: BannerRow): AuditSnapshot {
  return {
    imageArId: row.imageArId,
    imageEnId: row.imageEnId,
    phoneImageArId: row.phoneImageArId,
    phoneImageEnId: row.phoneImageEnId,
    link:
      row.linkKind === null
        ? null
        : `${row.linkKind}:${row.linkId ?? row.linkUrl ?? ''}`,
    startsAt: row.startsAt?.toISOString() ?? null,
    endsAt: row.endsAt?.toISOString() ?? null,
    sortOrder: String(row.sortOrder),
    isActive: String(row.isActive),
  };
}
