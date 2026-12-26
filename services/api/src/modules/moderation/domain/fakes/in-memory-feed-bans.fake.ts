import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { BannedUserFilter } from '../banned-user-filter.type';
import type { FeedBan } from '../feed-ban.type';
import type { FeedBanState } from '../feed-ban-state.type';
import type { FeedBans } from '../ports/feed-bans.port';

/** FeedBans in memory (unit tests only): `users` holds the customers; `locks` lists the ids locked; `listBanned` ignores `q`. */
export class InMemoryFeedBans implements FeedBans {
  users: FeedBanState[] = [];
  locks: string[] = [];

  constructor(
    private readonly names: ReadonlyMap<string, string> = new Map(),
  ) {}

  add(id: string, over: Partial<FeedBanState> = {}): FeedBanState {
    const user: FeedBanState = {
      id,
      name: this.names.get(id) ?? null,
      phone: '+966500000000',
      isFeedSeller: false,
      feedBanned: false,
      feedBannedAt: null,
      feedBanReason: null,
      bannedBy: null,
      reportId: null,
      ...over,
    };
    this.users.push(user);
    return user;
  }

  isBanned = (userId: string): boolean =>
    this.users.some((u) => u.id === userId && u.feedBanned);

  find(userId: string): Promise<FeedBanState | null> {
    return Promise.resolve(this.users.find((u) => u.id === userId) ?? null);
  }

  lockForWrite(userId: string): Promise<FeedBanState | null> {
    this.locks.push(userId);
    return this.find(userId);
  }

  ban(userId: string, ban: FeedBan): Promise<FeedBanState> {
    return Promise.resolve(
      this.put(userId, {
        feedBanned: true,
        feedBannedAt: ban.at,
        feedBanReason: ban.reason,
        bannedBy: {
          id: ban.actorId,
          name: this.names.get(ban.actorId) ?? null,
        },
        reportId: ban.reportId,
      }),
    );
  }

  unban(userId: string): Promise<FeedBanState> {
    return Promise.resolve(
      this.put(userId, {
        feedBanned: false,
        feedBannedAt: null,
        feedBanReason: null,
        bannedBy: null,
        reportId: null,
      }),
    );
  }

  listBanned(
    _filter: BannedUserFilter,
    page: PageRequest,
  ): Promise<Page<FeedBanState>> {
    const rows = this.users
      .filter((u) => u.feedBanned)
      .map((user) => ({
        id: user.id,
        createdAt: user.feedBannedAt ?? new Date(0),
        user,
      }));
    const found = keysetPage(rows, page);
    return Promise.resolve({
      ...found,
      items: found.items.map((row) => row.user),
    });
  }

  private put(userId: string, change: Partial<FeedBanState>): FeedBanState {
    const user = this.users.find((u) => u.id === userId);
    if (user === undefined) throw new Error(`Unknown user ${userId}`);
    const stored = { ...user, ...change };
    this.users = this.users.map((u) => (u.id === userId ? stored : u));
    return stored;
  }
}
