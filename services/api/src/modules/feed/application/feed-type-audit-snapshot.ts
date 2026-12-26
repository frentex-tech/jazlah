import type { AuditSnapshot } from '@infra/audit/audit-snapshot.type';
import type { FeedType } from '../domain/feed-type.type';

/** A feed type's fields as the audit log records them. */
export function feedTypeAuditSnapshot(type: FeedType): AuditSnapshot {
  return {
    code: type.code,
    nameAr: type.name.ar,
    nameEn: type.name.en,
    sortOrder: String(type.sortOrder),
    isHidden: String(type.isHidden),
  };
}
