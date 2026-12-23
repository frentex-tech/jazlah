import { Injectable } from '@nestjs/common';
import { CustomerProfilesService, phoneSearchParts } from '@modules/customers';
import { UsersService } from '@modules/users';
import type { OccasionCustomer } from '../domain/occasion-customer.type';
import type { OccasionCustomers } from '../domain/ports/occasion-customers.port';

/**
 * shortcut: a search answers at most this many customers (the most recent); bound the
 * queue's search with a join if a name or mobile part ever matches more.
 */
const SEARCH_LIMIT = 200;

/** `OccasionCustomers` on the users module's accounts (mobile) and the customers module's profiles (name). */
@Injectable()
export class UsersOccasionCustomers implements OccasionCustomers {
  constructor(
    private readonly users: UsersService,
    private readonly profiles: CustomerProfilesService,
  ) {}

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

  async contactsOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, OccasionCustomer>> {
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
          id,
          name: profiles.get(id)?.fullName ?? null,
          phone: phones.get(id) ?? null,
        },
      ]),
    );
  }
}
