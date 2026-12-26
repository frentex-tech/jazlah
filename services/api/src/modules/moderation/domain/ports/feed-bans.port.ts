import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { BannedUserFilter } from '../banned-user-filter.type';
import type { FeedBan } from '../feed-ban.type';
import type { FeedBanState } from '../feed-ban-state.type';

export const FEED_BANS = Symbol('FEED_BANS');

/**
 * Customers' feed ban state (the `users.feed_ban*` columns, contract §8). Null for an
 * unknown user and for one who isn't a customer. Writes run in the caller's transaction;
 * take `lockForWrite` first. Lock order: the user, then reports.
 */
export interface FeedBans {
  find(userId: string): Promise<FeedBanState | null>;

  /** The user row locked (`SELECT … FOR UPDATE`). */
  lockForWrite(userId: string): Promise<FeedBanState | null>;

  /** Sets the ban on a locked user who isn't banned; the state as stored. */
  ban(userId: string, ban: FeedBan): Promise<FeedBanState>;

  /** Clears the ban of a locked banned user (every `feed_ban*` column); the state as stored. */
  unban(userId: string): Promise<FeedBanState>;

  /** Banned users, newest ban first (cursor on `feedBannedAt`, id). */
  listBanned(
    filter: BannedUserFilter,
    page: PageRequest,
  ): Promise<Page<FeedBanState>>;
}
