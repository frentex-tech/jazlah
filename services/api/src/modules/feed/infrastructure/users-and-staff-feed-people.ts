import { Injectable } from '@nestjs/common';
import { CustomerProfilesService, phoneSearchParts } from '@modules/customers';
import { StaffMembersService } from '@modules/staff';
import { UsersService } from '@modules/users';
import type { FeedPersonContact } from '../domain/feed-person-contact.type';
import type { FeedPeople } from '../domain/ports/feed-people.port';

/**
 * shortcut: a search answers at most this many customers (the most recent), as the
 * occasions admin search; bound it with a join if a name or mobile part ever matches more.
 */
const SEARCH_LIMIT = 200;

/** `FeedPeople` on the users module (mobile), the customers module (full name) and the staff module (staff names). */
@Injectable()
export class UsersAndStaffFeedPeople implements FeedPeople {
  constructor(
    private readonly users: UsersService,
    private readonly profiles: CustomerProfilesService,
    private readonly staff: StaffMembersService,
  ) {}

  async contactsOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, FeedPersonContact>> {
    const ids = [...new Set(userIds)];
    if (ids.length === 0) return new Map();
    const [accounts, profiles] = await Promise.all([
      this.users.listCustomers(
        { search: { phoneParts: [], ids } },
        { cursor: null, limit: ids.length },
      ),
      this.profiles.profilesOf(ids),
    ]);
    const phones = new Map(accounts.items.map((a) => [a.id, a.phone]));
    return new Map(
      ids.map((id) => [
        id,
        {
          name: profiles.get(id)?.fullName ?? null,
          phone: phones.get(id) ?? null,
        },
      ]),
    );
  }

  staffNamesOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, string>> {
    return this.staff.namesOf(userIds);
  }

  named(text: string): Promise<readonly string[]> {
    return this.profiles.userIdsNamed(text);
  }

  async matching(text: string): Promise<readonly string[]> {
    const page = await this.users.listCustomers(
      {
        search: {
          phoneParts: phoneSearchParts(text),
          ids: await this.profiles.userIdsNamed(text),
        },
      },
      { cursor: null, limit: SEARCH_LIMIT },
    );
    return page.items.map((account) => account.id);
  }
}
