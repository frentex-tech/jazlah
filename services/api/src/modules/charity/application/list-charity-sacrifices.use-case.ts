import { Inject, Injectable } from '@nestjs/common';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { CHARITY_SACRIFICE_STATUSES } from '../domain/charity-sacrifice-statuses.constants';
import {
  CHARITY_SACRIFICES,
  type CharitySacrificeRepository,
} from '../domain/ports/charity-sacrifice.repository.port';
import {
  CHARITY_SETTINGS,
  type CharitySettingsRepository,
} from '../domain/ports/charity-settings.repository.port';
import type { CharitySacrificePageView } from './charity-sacrifice-page-view.type';

/** Sacrifices newest first, optionally of one status, with the shares left now (public and admin). */
@Injectable()
export class ListCharitySacrificesUseCase {
  constructor(
    @Inject(CHARITY_SACRIFICES)
    private readonly sacrifices: Pick<
      CharitySacrificeRepository,
      'listSacrifices'
    >,
    @Inject(CHARITY_SETTINGS)
    private readonly settings: Pick<CharitySettingsRepository, 'get'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    status: (typeof CHARITY_SACRIFICE_STATUSES)[number] | null,
    page: PageRequest,
  ): Promise<CharitySacrificePageView> {
    const [found, settings] = await Promise.all([
      this.sacrifices.listSacrifices(status, page, this.clock.now()),
      this.settings.get(),
    ]);
    return {
      page: found,
      maxSharesPerContribution: settings.maxSharesPerContribution,
    };
  }
}
