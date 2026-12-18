import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  CHARITY_CONTRIBUTIONS,
  type CharityContributionRepository,
} from '../domain/ports/charity-contribution.repository.port';
import {
  CHARITY_SACRIFICES,
  type CharitySacrificeRepository,
} from '../domain/ports/charity-sacrifice.repository.port';
import {
  CHARITY_SETTINGS,
  type CharitySettingsRepository,
} from '../domain/ports/charity-settings.repository.port';
import type { CharityContributionView } from './charity-contribution-view.type';

/** The customer's contributions, newest first, each with its sacrifice as it is now. */
@Injectable()
export class ListMyCharityContributionsUseCase {
  constructor(
    @Inject(CHARITY_CONTRIBUTIONS)
    private readonly contributions: Pick<
      CharityContributionRepository,
      'listOfUser'
    >,
    @Inject(CHARITY_SACRIFICES)
    private readonly sacrifices: Pick<
      CharitySacrificeRepository,
      'findSacrifices'
    >,
    @Inject(CHARITY_SETTINGS)
    private readonly settings: Pick<CharitySettingsRepository, 'get'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    userId: string,
    page: PageRequest,
  ): Promise<Page<CharityContributionView>> {
    const found = await this.contributions.listOfUser(userId, page);
    const [sacrifices, settings] = await Promise.all([
      this.sacrifices.findSacrifices(
        [...new Set(found.items.map((item) => item.sacrificeId))],
        this.clock.now(),
      ),
      this.settings.get(),
    ]);
    return {
      items: found.items.flatMap((contribution) => {
        const sacrifice = sacrifices.get(contribution.sacrificeId);
        return sacrifice === undefined
          ? []
          : [
              {
                contribution,
                sacrifice,
                maxSharesPerContribution: settings.maxSharesPerContribution,
              },
            ];
      }),
      nextCursor: found.nextCursor,
    };
  }
}
