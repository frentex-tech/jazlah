import { Inject, Injectable } from '@nestjs/common';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { CHARITY_AUDIT_ACTIONS } from '../domain/charity-audit-actions.constants';
import type { NewCharitySacrifice } from '../domain/new-charity-sacrifice.type';
import {
  CHARITY_SACRIFICES,
  type CharitySacrificeRepository,
} from '../domain/ports/charity-sacrifice.repository.port';
import {
  CHARITY_SETTINGS,
  type CharitySettingsRepository,
} from '../domain/ports/charity-settings.repository.port';
import type { CharitySacrificeView } from './charity-sacrifice-view.type';

/** An admin opens a sacrifice by hand (another may be open too); audited. */
@Injectable()
export class CreateCharitySacrificeUseCase {
  constructor(
    @Inject(CHARITY_SACRIFICES)
    private readonly sacrifices: Pick<
      CharitySacrificeRepository,
      'createSacrifice'
    >,
    @Inject(CHARITY_SETTINGS)
    private readonly settings: Pick<CharitySettingsRepository, 'get'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  async execute(
    actorId: string,
    sacrifice: NewCharitySacrifice,
  ): Promise<CharitySacrificeView> {
    const created = await this.transactions.run(async () => {
      const row = await this.sacrifices.createSacrifice(sacrifice);
      await this.audit.write({
        actorId,
        action: CHARITY_AUDIT_ACTIONS.sacrificeCreated,
        entity: 'charity_sacrifice',
        entityId: row.id,
        metadata: {
          animal: row.animal,
          totalShares: row.totalShares,
          priceHalalasPerShare: row.pricePerShare.halalas,
        },
      });
      return row;
    });
    const { maxSharesPerContribution } = await this.settings.get();
    return { sacrifice: created, maxSharesPerContribution };
  }
}
