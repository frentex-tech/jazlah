import { Inject, Injectable } from '@nestjs/common';
import type { FeedType } from '../domain/feed-type.type';
import {
  FEED_TYPES,
  type FeedTypesRepository,
} from '../domain/ports/feed-types.repository.port';

/** The visible feed types, by `sortOrder` then the AR name (feed.md §4.1). */
@Injectable()
export class ListPublicFeedTypesUseCase {
  constructor(
    @Inject(FEED_TYPES)
    private readonly types: Pick<FeedTypesRepository, 'listVisible'>,
  ) {}

  execute(): Promise<FeedType[]> {
    return this.types.listVisible();
  }
}
