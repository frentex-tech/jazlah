import type { ChatParticipant } from '../chat-participant.type';
import type { ChatParticipants } from '../ports/chat-participants.port';

/** ChatParticipants from a set map (unit tests only). */
export class FixedChatParticipants implements ChatParticipants {
  people = new Map<string, ChatParticipant>();
  feedBanned = new Set<string>();

  isFeedBanned(userId: string): Promise<boolean> {
    return Promise.resolve(this.feedBanned.has(userId));
  }

  describe(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, ChatParticipant>> {
    const found = new Map<string, ChatParticipant>();
    for (const id of userIds) {
      const person = this.people.get(id);
      if (person !== undefined) found.set(id, person);
    }
    return Promise.resolve(found);
  }
}
