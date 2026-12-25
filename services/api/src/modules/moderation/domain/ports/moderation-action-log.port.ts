import type { ModerationStep } from '../moderation-step.type';
import type { NewModerationStep } from '../new-moderation-step.type';

export const MODERATION_ACTION_LOG = Symbol('MODERATION_ACTION_LOG');

/** Every moderation step (table `feed_moderation_actions`, append-only), in the caller's transaction. */
export interface ModerationActionLog {
  /** Appends a step; a second `report_warned` on one report is refused by its unique index. */
  append(step: NewModerationStep): Promise<ModerationStep>;

  /** A report's steps, oldest first, with their actors' names. */
  listForReport(reportId: string): Promise<readonly ModerationStep[]>;
}
