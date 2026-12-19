import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { CHARITY_AUDIT_ACTIONS } from '../domain/charity-audit-actions.constants';
import type { NewCharityProof } from '../domain/new-charity-proof.type';
import {
  CHARITY_CONTRIBUTIONS,
  type CharityContributionRepository,
} from '../domain/ports/charity-contribution.repository.port';
import {
  CHARITY_PROOF_FILES,
  type CharityProofFiles,
} from '../domain/ports/charity-proof-files.port';
import {
  CHARITY_SACRIFICES,
  type CharitySacrificeRepository,
} from '../domain/ports/charity-sacrifice.repository.port';
import {
  CHARITY_SETTINGS,
  type CharitySettingsRepository,
} from '../domain/ports/charity-settings.repository.port';
import type { CharitySacrificeView } from './charity-sacrifice-view.type';
import type { ExecuteCharitySacrificeCommand } from './execute-charity-sacrifice-command.type';

const PROOF_PURPOSE = 'charity.proof';

/**
 * An admin marks a full sacrifice executed with its proof (FR-CHR-02), audited, and every
 * paid contributor gets one `charity_executed` notification (an outbox fact in the same
 * transaction). VALIDATION_FAILED on `proofMediaIds` (`charityProof`) unless every file is a
 * ready public `charity.proof` upload, and on `slaughteredAt` (`notInFuture`) after today in
 * Riyadh; NOT_FOUND for no sacrifice; CHARITY_SACRIFICE_ALREADY_EXECUTED once executed;
 * CHARITY_SACRIFICE_NOT_FULL while it is still open.
 */
@Injectable()
export class ExecuteCharitySacrificeUseCase {
  constructor(
    @Inject(CHARITY_SACRIFICES)
    private readonly sacrifices: Pick<
      CharitySacrificeRepository,
      'lockSacrifice' | 'markExecuted' | 'findSacrifice'
    >,
    @Inject(CHARITY_CONTRIBUTIONS)
    private readonly contributions: Pick<
      CharityContributionRepository,
      'paidContributorIds'
    >,
    @Inject(CHARITY_PROOF_FILES)
    private readonly files: CharityProofFiles,
    @Inject(CHARITY_SETTINGS)
    private readonly settings: Pick<CharitySettingsRepository, 'get'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(OutboxWriter)
    private readonly outbox: Pick<OutboxWriter, 'write'>,
  ) {}

  async execute(
    actorId: string,
    sacrificeId: string,
    command: ExecuteCharitySacrificeCommand,
  ): Promise<CharitySacrificeView> {
    const now = this.clock.now();
    if (
      command.slaughteredAt !== null &&
      command.slaughteredAt > RiyadhCalendar.dateOf(now)
    )
      refuse('slaughteredAt', 'notInFuture');
    const proof = await this.proofOf(command.proofMediaIds);
    await this.transactions.run(async () => {
      const sacrifice = await this.sacrifices.lockSacrifice(sacrificeId, now);
      if (sacrifice === null) throw new AppError(ErrorCode.NOT_FOUND);
      if (sacrifice.status === 'executed')
        throw new AppError(ErrorCode.CHARITY_SACRIFICE_ALREADY_EXECUTED);
      if (sacrifice.status !== 'full')
        throw new AppError(ErrorCode.CHARITY_SACRIFICE_NOT_FULL);
      await this.sacrifices.markExecuted(sacrificeId, now, {
        slaughteredAt: command.slaughteredAt,
        distributionArea: command.distributionArea,
        familiesServed: command.familiesServed,
        proof,
      });
      const contributors =
        await this.contributions.paidContributorIds(sacrificeId);
      for (const userId of contributors)
        await this.outbox.write(
          `charity-executed:${sacrificeId}:${userId}`,
          'notifications.transactional',
          {
            userId,
            charitySacrificeId: sacrificeId,
            kind: 'charity_executed',
          },
        );
      await this.audit.write({
        actorId,
        action: CHARITY_AUDIT_ACTIONS.sacrificeExecuted,
        entity: 'charity_sacrifice',
        entityId: sacrificeId,
        metadata: {
          proofCount: proof.length,
          contributorsNotified: contributors.length,
          slaughteredAt: command.slaughteredAt,
          familiesServed: command.familiesServed,
        },
      });
    });
    const executed = await this.sacrifices.findSacrifice(sacrificeId, now);
    if (executed === null) throw new AppError(ErrorCode.NOT_FOUND);
    const { maxSharesPerContribution } = await this.settings.get();
    return { sacrifice: executed, maxSharesPerContribution };
  }

  private async proofOf(ids: readonly string[]): Promise<NewCharityProof[]> {
    const found = new Map(
      (await this.files.find(ids)).map((file) => [file.id, file]),
    );
    return ids.map((id) => {
      const file = found.get(id);
      if (
        file === undefined ||
        file.purpose !== PROOF_PURPOSE ||
        !file.isReady ||
        file.url === null ||
        file.contentType === null
      )
        return refuse('proofMediaIds', 'charityProof');
      return {
        mediaId: id,
        kind: file.contentType.startsWith('video/') ? 'video' : 'photo',
        url: file.url,
      };
    });
  }
}

function refuse(field: string, constraint: string): never {
  const details: FieldError[] = [{ field, constraints: [constraint] }];
  throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
}
