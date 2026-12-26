import type { MODERATION_ACTION_KINDS } from './moderation-action-kinds.constants';

export type ModerationActionKind = (typeof MODERATION_ACTION_KINDS)[number];
