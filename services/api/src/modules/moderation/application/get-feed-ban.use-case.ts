import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FeedBanState } from '../domain/feed-ban-state.type';
import { FEED_BANS, type FeedBans } from '../domain/ports/feed-bans.port';

/** A customer's feed ban state (contract §5.5); NOT_FOUND for an unknown user or one who isn't a customer. */
@Injectable()
export class GetFeedBanUseCase {
  constructor(
    @Inject(FEED_BANS) private readonly bans: Pick<FeedBans, 'find'>,
  ) {}

  async execute(userId: string): Promise<FeedBanState> {
    const state = await this.bans.find(userId);
    if (state === null) throw new AppError(ErrorCode.NOT_FOUND);
    return state;
  }
}
