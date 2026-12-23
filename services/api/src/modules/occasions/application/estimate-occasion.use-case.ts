import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { estimateOccasion } from '../domain/estimate-occasion';
import type { OccasionDraftCommand } from './occasion-draft-command.type';
import type { OccasionEstimateView } from './occasion-estimate-view.type';
import { PrepareOccasionDraftUseCase } from './prepare-occasion-draft.use-case';

/**
 * The price of a request before it is sent (contract §5.1, `/estimate`): the same checks
 * and errors as `POST` (`PrepareOccasionDraftUseCase`), without notes, nothing stored.
 * `reviewReason` says whether `POST` would wait for an admin quote.
 */
@Injectable()
export class EstimateOccasionUseCase {
  constructor(
    @Inject(PrepareOccasionDraftUseCase)
    private readonly prepare: Pick<PrepareOccasionDraftUseCase, 'execute'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    command: Omit<OccasionDraftCommand, 'notes'>,
  ): Promise<OccasionEstimateView> {
    const { draft, settings } = await this.prepare.execute(
      { ...command, notes: null },
      this.clock.now(),
    );
    return { lines: draft.lines, estimate: estimateOccasion(draft, settings) };
  }
}
