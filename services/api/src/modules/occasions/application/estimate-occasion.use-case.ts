import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { estimateOccasion } from '../domain/estimate-occasion';
import type { OccasionEstimateCommand } from './occasion-estimate-command.type';
import type { OccasionEstimateView } from './occasion-estimate-view.type';
import { PrepareOccasionDraftUseCase } from './prepare-occasion-draft.use-case';

/**
 * The price of a request before it is sent (contract §5.1, `/estimate`): only `lines` is
 * required, the rest checked as `POST` checks it when sent (`PrepareOccasionDraftUseCase`),
 * nothing stored. `reviewReason` (notes included) says whether `POST` would wait for an
 * admin quote.
 */
@Injectable()
export class EstimateOccasionUseCase {
  constructor(
    @Inject(PrepareOccasionDraftUseCase)
    private readonly prepare: Pick<PrepareOccasionDraftUseCase, 'execute'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    command: OccasionEstimateCommand,
  ): Promise<OccasionEstimateView> {
    const prepared = await this.prepare.execute(command, this.clock.now());
    return {
      lines: prepared.lines,
      estimate: estimateOccasion(
        { ...prepared, notes: command.notes },
        prepared.settings,
      ),
    };
  }
}
