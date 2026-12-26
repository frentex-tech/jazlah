import type { NamedUserRef } from './named-user-ref.type';
import type { NewModerationStep } from './new-moderation-step.type';

/** A stored moderation step, with the staff member who took it (null for a cascade). Its id keys its notice (§9). */
export type ModerationStep = Omit<NewModerationStep, 'actorId' | 'at'> &
  Readonly<{ id: string; actor: NamedUserRef | null; createdAt: Date }>;
