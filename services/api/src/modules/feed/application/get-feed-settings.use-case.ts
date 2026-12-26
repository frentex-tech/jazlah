import { Inject, Injectable } from '@nestjs/common';
import type { FeedSettings } from '../domain/feed-settings.type';
import {
  FEED_SETTINGS,
  type FeedSettingsRepository,
} from '../domain/ports/feed-settings.repository.port';

/** The feed rules (feed.md §6; the defaults until an admin saves them). */
@Injectable()
export class GetFeedSettingsUseCase {
  constructor(
    @Inject(FEED_SETTINGS)
    private readonly settings: Pick<FeedSettingsRepository, 'get'>,
  ) {}

  execute(): Promise<FeedSettings> {
    return this.settings.get();
  }
}
