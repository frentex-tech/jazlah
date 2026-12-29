import { Inject, Injectable } from '@nestjs/common';
import { CustomerProfilesService } from '@modules/customers';
import { UsersService } from '@modules/users';
import type { ReservedAnimalCustomer } from '../domain/reserved-animal-customer.type';
import type { ReservedAnimalCustomers } from '../domain/ports/reserved-animal-customers.port';

/** `ReservedAnimalCustomers` on the users module's accounts (phone) and the customers module's profiles (name), as occasions reads them. */
@Injectable()
export class UsersReservedAnimalCustomers implements ReservedAnimalCustomers {
  constructor(
    @Inject(UsersService)
    private readonly users: Pick<UsersService, 'listCustomers'>,
    @Inject(CustomerProfilesService)
    private readonly profiles: Pick<CustomerProfilesService, 'profilesOf'>,
  ) {}

  async customersOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalCustomer>> {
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
