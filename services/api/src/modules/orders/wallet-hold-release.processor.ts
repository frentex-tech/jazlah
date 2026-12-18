import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { ReleaseWalletHoldsUseCase } from './application/release-wallet-holds.use-case';
import { WALLET_HOLD_RELEASE } from './wallet-hold-release.constants';

/**
 * Runs the wallet-hold-release job (scheduled by WalletHoldReleaseScheduler). An entry
 * point only: `ReleaseWalletHoldsUseCase` holds the rule and is idempotent. No payload;
 * the result is how many orders it looked at.
 */
@Processor(QUEUE_NAMES.walletHoldRelease)
export class WalletHoldReleaseProcessor extends JobProcessor<unknown, number> {
  constructor(private readonly release: ReleaseWalletHoldsUseCase) {
    super();
  }

  protected handle(
    _job: Job<unknown, number>,
    signal: AbortSignal,
  ): Promise<number> {
    return this.release.execute(WALLET_HOLD_RELEASE.batchSize, signal);
  }
}
