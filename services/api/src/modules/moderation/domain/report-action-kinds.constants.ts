import type { ModerationActionKind } from './moderation-action-kind.type';
import type { ReportAction } from './report-action.type';

/** The `feed_moderation_actions` row each report action writes (contract §5.4, §8). */
export const REPORT_ACTION_KINDS: Readonly<
  Record<ReportAction, ModerationActionKind>
> = {
  remove_content: 'post_removed',
  warn: 'report_warned',
  ban: 'user_banned',
  close: 'report_closed',
  dismiss: 'report_dismissed',
};
