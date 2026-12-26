import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { BannedUserFilter } from '../domain/banned-user-filter.type';
import type { FeedBanState } from '../domain/feed-ban-state.type';
import { FEED_BANS, type FeedBans } from '../domain/ports/feed-bans.port';

/** The banned customers, newest ban first (contract §5.5). */
@Injectable()
export class ListBannedFeedUsersUseCase {
  constructor(
    @Inject(FEED_BANS) private readonly bans: Pick<FeedBans, 'listBanned'>,
  ) {}

  execute(
    filter: BannedUserFilter,
    page: PageRequest,
  ): Promise<Page<FeedBanState>> {
    return this.bans.listBanned(filter, page);
  }
}
