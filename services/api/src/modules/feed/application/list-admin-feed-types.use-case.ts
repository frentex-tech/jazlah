import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { AdminFeedType } from '../domain/admin-feed-type.type';
import {
  FEED_TYPES,
  type FeedTypesRepository,
} from '../domain/ports/feed-types.repository.port';

/** The feed types for the admin, with each one's live listings count (feed.md §4.7). */
@Injectable()
export class ListAdminFeedTypesUseCase {
  constructor(
    @Inject(FEED_TYPES)
    private readonly types: Pick<FeedTypesRepository, 'listForAdmin'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(includeHidden: boolean): Promise<AdminFeedType[]> {
    return this.types.listForAdmin(includeHidden, this.clock.now());
  }
}
