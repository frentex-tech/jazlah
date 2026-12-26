import type { ModeratedParticipant } from './moderated-participant.type';

/** A conversation as moderation shows it (#150): its two participants, buyer first, and its context. */
export type ModeratedConversation = Readonly<{
  id: string;
  participants: readonly [ModeratedParticipant, ModeratedParticipant];
  context: Readonly<{ type: 'feed_listing' | 'feed_buy_request'; id: string }>;
}>;
