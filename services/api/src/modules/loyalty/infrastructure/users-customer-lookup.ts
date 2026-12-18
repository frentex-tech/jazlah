import { Injectable } from '@nestjs/common';
import { UsersService } from '@modules/users';
import type { CustomerLookup } from '../domain/ports/customer-lookup.port';

/** `CustomerLookup` through the users module. */
@Injectable()
export class UsersCustomerLookup implements CustomerLookup {
  constructor(private readonly users: UsersService) {}

  async exists(userId: string): Promise<boolean> {
    return (await this.users.findById(userId)) !== null;
  }
}
