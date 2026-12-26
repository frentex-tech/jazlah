// The mock's pure moderation rules (moderation.md §3.2, §5.3): relative imports only, so types.test.ts runs them under
// plain node.
import type { ListingStatus, PostAction, Report, ReportAction, ReportStatus, RequestStatus } from './types.ts';

/** §3.2: only the actions valid now; a closed report has none, and every live one keeps `dismiss` or `close`. */
export function reportAllowedActions(
  r: { status: ReportStatus; actions: Pick<Report['actions'][number], 'action'>[] },
  /** `postStatus` null: the post is gone (deleted), as the API's `context.status`. */
  ctx: { postStatus: ListingStatus | RequestStatus | null; userBanned: boolean },
): ReportAction[] {
  if (r.status !== 'open' && r.status !== 'in_review') return [];
  const ok: Record<ReportAction, boolean> = {
    remove_content: ctx.postStatus !== 'removed' && ctx.postStatus !== null,
    warn: !r.actions.some((a) => a.action === 'warn'),
    ban: !ctx.userBanned,
    close: r.status === 'in_review',
    dismiss: r.status === 'open',
  };
  return (Object.keys(ok) as ReportAction[]).filter((a) => ok[a]);
}

/** §3.2: the status a report action leads to. */
export const reportStatusAfter = (action: ReportAction): ReportStatus =>
  action === 'remove_content' || action === 'warn' ? 'in_review' : action === 'dismiss' ? 'dismissed' : 'actioned';

export const isLive = (s: ReportStatus) => s === 'open' || s === 'in_review';

/** §5.3: remove while not removed, restore only when removed. */
export const postAllowedActions = (status: ListingStatus | RequestStatus): PostAction[] => (status === 'removed' ? ['restore'] : ['remove']);

/** §5.3: a restored post is live again while `expiresAt` is ahead (a paused listing comes back active), else expired. */
export const restoredStatus = <T extends 'active' | 'open'>(live: T, expiresAt: string, now: Date): T | 'expired' =>
  new Date(expiresAt).getTime() > now.getTime() ? live : 'expired';

/** The Riyadh day (UTC+3, no DST) of an ISO time, for the `from`/`to` filters. */
export const riyadhDay = (iso: string) => new Date(new Date(iso).getTime() + 3 * 3_600_000).toISOString().slice(0, 10);

/** §5.4: `q` matches the report number (`2041` or `#2041`) or a name. */
export const reportMatches = (r: { number: number; reporter: { name: string | null }; reportedUser: { name: string | null } }, q: string) => {
  const n = q.trim().replace(/^#/, '').toLowerCase();
  return String(r.number) === n || [r.reporter.name, r.reportedUser.name].some((v) => !!v?.toLowerCase().includes(n));
};
