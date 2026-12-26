import type { AuditSnapshot } from '@infra/audit/audit-snapshot.type';
import type { FeedSettings } from '../domain/feed-settings.type';

/** The feed rules as the audit log records them. */
export function feedSettingsAuditSnapshot(
  settings: FeedSettings,
): AuditSnapshot {
  return {
    listingDays: String(settings.listingDays),
    expiringSoonHours: String(settings.expiringSoonHours),
    buyRequestDays: String(settings.buyRequestDays),
    maxActiveListings: String(settings.maxActiveListings),
  };
}
