import type { AuditSnapshot } from '@infra/audit/audit-snapshot.type';
import type { PopupRow } from './popup-row.type';

/** A pop-up's fields for its audit entry. */
export function popupSnapshot(row: PopupRow): AuditSnapshot {
  return {
    titleAr: row.titleAr,
    titleEn: row.titleEn,
    bodyAr: row.bodyAr,
    bodyEn: row.bodyEn,
    imageId: row.imageId,
    link:
      row.linkKind === null
        ? null
        : `${row.linkKind}:${row.linkId ?? row.linkUrl ?? ''}`,
    frequency: row.frequency,
    audience: row.audience,
    startsAt: row.startsAt?.toISOString() ?? null,
    endsAt: row.endsAt?.toISOString() ?? null,
    isActive: String(row.isActive),
  };
}
