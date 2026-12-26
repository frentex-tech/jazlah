import { Injectable } from '@nestjs/common';
import { CustomerProfilesService } from '@modules/customers';
import { UsersService } from '@modules/users';
import type { ChatParticipant } from '../domain/chat-participant.type';
import type { ChatParticipants } from '../domain/ports/chat-participants.port';

/** `ChatParticipants` on the users module (account state) and the customers module (name, language). */
@Injectable()
export class UsersChatParticipants implements ChatParticipants {
  constructor(
    private readonly users: UsersService,
    private readonly profiles: CustomerProfilesService,
  ) {}

  async describe(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, ChatParticipant>> {
    const ids = [...new Set(userIds)];
    if (ids.length === 0) return new Map();
    // shortcut: one primary-key read per user (at most a page, 50); add a batch read to UsersService if lists grow.
    const [users, profiles] = await Promise.all([
      Promise.all(ids.map((id) => this.users.findById(id))),
      this.profiles.profilesOf(ids),
    ]);
    const found = new Map<string, ChatParticipant>();
    for (const user of users) {
      if (user === null) continue;
      const profile = profiles.get(user.id);
      found.set(user.id, {
        userId: user.id,
        name: profile?.fullName ?? null,
        disabled: user.disabledAt !== null,
        language: profile?.preferredLanguage ?? 'ar',
      });
    }
    return found;
  }

  async isCustomer(userId: string): Promise<boolean> {
    return (await this.users.findCustomer(userId)) !== null;
  }

  async isFeedBanned(userId: string): Promise<boolean> {
    return (
      (await this.users.feedBansOf([userId])).get(userId)?.feedBanned === true
    );
  }
}
