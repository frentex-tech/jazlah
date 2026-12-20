import { Injectable } from '@nestjs/common';
import type { CustomerStatusChecker } from '@common/auth/customer-status-checker.interface';
import { UsersService } from '@modules/users';

/** CustomerStatusChecker on UsersService: blocked while the user's `disabledAt` is set. */
@Injectable()
export class UsersServiceCustomerStatusChecker implements CustomerStatusChecker {
  constructor(private readonly users: UsersService) {}

  async isBlocked(userId: string): Promise<boolean> {
    return ((await this.users.findById(userId))?.disabledAt ?? null) !== null;
  }
}
