import type { AuditMetadata } from './audit-metadata.type';
import type { AuditSnapshot } from './audit-snapshot.type';

/** One audit log entry: who did what to which entity. */
export type AuditEntry = Readonly<{
  /** The user who acted; null for the system (a job, a command, a webhook). */
  actorId: string | null;
  /** What happened, `domain.entity.action` (`vendors.vendor.suspended`). */
  action: string;
  /** The kind of entity acted on (`vendor`). */
  entity: string;
  entityId: string;
  metadata?: AuditMetadata;
  /** A readable name of the entity (an order number, a role name), for the audit log page. */
  entityLabel?: string | null;
  /** The fields before and after; left out when the action has no snapshot. */
  before?: AuditSnapshot | null;
  after?: AuditSnapshot | null;
  /** The request's address; left out for the system. */
  ip?: string | null;
}>;
