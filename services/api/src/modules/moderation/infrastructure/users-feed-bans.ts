import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { phoneSearchParts } from '@modules/customers';
import { UsersService, type CustomerFeedBan } from '@modules/users';
import type { BannedUserFilter } from '../domain/banned-user-filter.type';
import type { FeedBan } from '../domain/feed-ban.type';
import type { FeedBanState } from '../domain/feed-ban-state.type';
import type { FeedBans } from '../domain/ports/feed-bans.port';
import { ModerationMapper } from './moderation.mapper';
import { ProfilesAndStaffModerationNames } from './profiles-and-staff-moderation-names';

/**
 * `FeedBans` through the users module (the `users.feed_ban*` columns are users', rule 16):
 * the row lock is `UsersService.lockForWrite`, the ban a conditional update; names from
 * customer profiles and staff.
 */
@Injectable()
export class UsersFeedBans implements FeedBans {
  constructor(
    private readonly users: UsersService,
    private readonly names: ProfilesAndStaffModerationNames,
  ) {}

  async find(userId: string): Promise<FeedBanState | null> {
    const ban = (await this.users.feedBansOf([userId])).get(userId);
    return ban === undefined
      ? null
      : ((await this.withNames([ban]))[0] ?? null);
  }

  async lockForWrite(userId: string): Promise<FeedBanState | null> {
    return (await this.users.lockForWrite(userId)) === null
      ? null
      : this.find(userId);
  }

  async ban(userId: string, ban: FeedBan): Promise<FeedBanState> {
    return this.stored(
      await this.users.setFeedBan(userId, {
        at: ban.at,
        reason: ban.reason,
        byId: ban.actorId,
        reportId: ban.reportId,
      }),
    );
  }

  async unban(userId: string): Promise<FeedBanState> {
    return this.stored(await this.users.setFeedBan(userId, null));
  }

  async listBanned(
    filter: BannedUserFilter,
    page: PageRequest,
  ): Promise<Page<FeedBanState>> {
    const q = filter.q?.trim();
    const found = await this.users.listFeedBanned(
      q === undefined || q === ''
        ? undefined
        : {
            phoneParts: phoneSearchParts(q),
            ids: await this.names.customersNamed(q),
          },
      page,
    );
    return { ...found, items: await this.withNames(found.items) };
  }

  /** The port's callers lock and check the state first, so a null here is a broken invariant. */
  private async stored(ban: CustomerFeedBan | null): Promise<FeedBanState> {
    const [state] = ban === null ? [] : await this.withNames([ban]);
    if (state === undefined) throw new AppError(ErrorCode.INTERNAL_ERROR);
    return state;
  }

  private async withNames(
    bans: readonly CustomerFeedBan[],
  ): Promise<FeedBanState[]> {
    const [customers, staff] = await Promise.all([
      this.names.customers(bans.map((b) => b.id)),
      this.names.staffNames(
        bans.flatMap((b) => (b.feedBannedBy === null ? [] : [b.feedBannedBy])),
      ),
    ]);
    const names = new Map([...staff, ...customers]);
    return bans.map((b) => ModerationMapper.toBanState(b, names));
  }
}
