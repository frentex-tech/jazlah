import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  CHARITY_SACRIFICES,
  type CharitySacrificeRepository,
} from '../domain/ports/charity-sacrifice.repository.port';
import {
  CHARITY_SETTINGS,
  type CharitySettingsRepository,
} from '../domain/ports/charity-settings.repository.port';
import type { CharitySacrificeView } from './charity-sacrifice-view.type';

/** One sacrifice with the shares left now; NOT_FOUND for an unknown id. */
@Injectable()
export class GetCharitySacrificeUseCase {
  constructor(
    @Inject(CHARITY_SACRIFICES)
    private readonly sacrifices: Pick<
      CharitySacrificeRepository,
      'findSacrifice'
    >,
    @Inject(CHARITY_SETTINGS)
    private readonly settings: Pick<CharitySettingsRepository, 'get'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(id: string): Promise<CharitySacrificeView> {
    const [sacrifice, settings] = await Promise.all([
      this.sacrifices.findSacrifice(id, this.clock.now()),
      this.settings.get(),
    ]);
    if (sacrifice === null) throw new AppError(ErrorCode.NOT_FOUND);
    return {
      sacrifice,
      maxSharesPerContribution: settings.maxSharesPerContribution,
    };
  }
}
