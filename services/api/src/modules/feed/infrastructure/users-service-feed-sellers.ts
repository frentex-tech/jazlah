import { Injectable } from '@nestjs/common';
import { UsersService } from '@modules/users';
import type { FeedSellers } from '../domain/ports/feed-sellers.port';

/** `FeedSellers` on `users.is_feed_seller` and `users.feed_banned`, through the users module. */
@Injectable()
export class UsersServiceFeedSellers implements FeedSellers {
  constructor(private readonly users: UsersService) {}

  async isSeller(userId: string): Promise<boolean> {
    return (await this.users.feedSellersAmong([userId])).length === 1;
  }

  async sellersAmong(userIds: readonly string[]): Promise<Set<string>> {
    return new Set(await this.users.feedSellersAmong(userIds));
  }

  async isBanned(userId: string): Promise<boolean> {
    return (
      (await this.users.feedBansOf([userId])).get(userId)?.feedBanned === true
    );
  }
}
