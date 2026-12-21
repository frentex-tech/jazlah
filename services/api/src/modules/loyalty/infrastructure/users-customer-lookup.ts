import { Injectable } from '@nestjs/common';
import { UsersService } from '@modules/users';
import type { CustomerLookup } from '../domain/ports/customer-lookup.port';

/** `CustomerLookup` through the users module: a customer, never a staff or vendor account (QA2 M-17). */
@Injectable()
export class UsersCustomerLookup implements CustomerLookup {
  constructor(private readonly users: UsersService) {}

  async exists(userId: string): Promise<boolean> {
    return (await this.users.findCustomer(userId)) !== null;
  }
}
