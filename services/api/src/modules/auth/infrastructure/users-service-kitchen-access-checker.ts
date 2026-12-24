import { Injectable } from '@nestjs/common';
import type { KitchenAccessChecker } from '@common/auth/kitchen-access-checker.interface';
import { UsersService } from '@modules/users';

/** KitchenAccessChecker on UsersService: active while the user's kitchen access to that kitchen is. */
@Injectable()
export class UsersServiceKitchenAccessChecker implements KitchenAccessChecker {
  constructor(private readonly users: UsersService) {}

  async isActive(userId: string, kitchenId: string): Promise<boolean> {
    const access = await this.users.findActiveAccess(userId, 'kitchen');
    return access?.organisationId === kitchenId;
  }
}
