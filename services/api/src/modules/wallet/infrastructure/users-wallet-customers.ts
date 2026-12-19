import { Injectable } from '@nestjs/common';
import { UsersService } from '@modules/users';
import type { WalletCustomers } from '../domain/ports/wallet-customers.port';

/** `WalletCustomers` on the users module's `UsersService`. */
@Injectable()
export class UsersWalletCustomers implements WalletCustomers {
  constructor(private readonly users: UsersService) {}

  async exists(userId: string): Promise<boolean> {
    return (await this.users.findById(userId)) !== null;
  }

  async isCustomer(userId: string): Promise<boolean> {
    return (await this.users.findCustomer(userId)) !== null;
  }
}
