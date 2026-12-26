import { Injectable } from '@nestjs/common';
import { CustomerProfilesService } from '@modules/customers';
import { firstNameOf } from '../domain/first-name-of';
import type { FeedFirstNames } from '../domain/ports/feed-first-names.port';

/** `FeedFirstNames` on the customers module: the first word of `fullName` (D-4). */
@Injectable()
export class CustomerProfilesFeedFirstNames implements FeedFirstNames {
  constructor(private readonly profiles: CustomerProfilesService) {}

  async firstNamesOf(
    userIds: readonly string[],
  ): Promise<Map<string, string | null>> {
    const profiles = await this.profiles.profilesOf(userIds);
    return new Map(
      [...profiles].map(([userId, profile]) => [
        userId,
        firstNameOf(profile.fullName),
      ]),
    );
  }
}
