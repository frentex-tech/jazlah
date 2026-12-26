import { Injectable } from '@nestjs/common';
import { UsersService } from '@modules/users';
import type { FeedUserPhones } from '../domain/ports/feed-user-phones.port';

/** `FeedUserPhones` on the users module. */
@Injectable()
export class UsersFeedUserPhones implements FeedUserPhones {
  constructor(private readonly users: UsersService) {}

  async phoneOf(userId: string): Promise<string | null> {
    return (await this.users.findById(userId))?.phone ?? null;
  }
}
