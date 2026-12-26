import type { ModerationActionKind } from './moderation-action-kind.type';
import type { ModerationSubjectType } from './moderation-subject-type.type';

/** One `feed_moderation_actions` row to append (contract §8); `actorId` is null only for `closed_by_cascade`. */
export type NewModerationStep = Readonly<{
  kind: ModerationActionKind;
  reportId: string | null;
  subjectType: ModerationSubjectType;
  subjectId: string;
  causedById: string | null;
  actorId: string | null;
  note: string | null;
  at: Date;
}>;
