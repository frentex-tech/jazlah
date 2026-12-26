import type { ChatParticipant } from '../chat-participant.type';

/** Injection token of the ChatParticipants port. */
export const CHAT_PARTICIPANTS = Symbol('CHAT_PARTICIPANTS');

/** Users' names, account state and language (the users and customers modules). */
export interface ChatParticipants {
  /** By user id; an unknown or deleted user is absent. */
  describe(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, ChatParticipant>>;

  /** True for a customer account (not staff, not deleted): the only users a customer may block. */
  isCustomer(userId: string): Promise<boolean>;

  /** True when moderation banned the user from the feed (moderation.md §8); false for an unknown user. */
  isFeedBanned(userId: string): Promise<boolean>;
}
