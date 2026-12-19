import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { balanceAfter } from '../domain/balance-after';
import { LOYALTY_AUDIT_ACTIONS } from '../domain/loyalty-audit-actions.constants';
import {
  CUSTOMER_LOOKUP,
  type CustomerLookup,
} from '../domain/ports/customer-lookup.port';
import {
  LOYALTY_SETTINGS,
  type LoyaltySettingsRepository,
} from '../domain/ports/loyalty-settings.repository.port';
import {
  POINTS_LEDGER,
  type PointsLedgerRepository,
} from '../domain/ports/points-ledger.repository.port';
import type { AdjustPointsCommand } from './adjust-points-command.type';
import type { PointsView } from './points-view.type';
import { readPoints } from './read-points';

/**
 * An admin credits or debits a customer's points, with the reason, in the ledger and the
 * audit log, under the account lock. A retry with the same key moves nothing (the entry's
 * key is `admin:<key>`); the same key with another body is IDEMPOTENCY_KEY_REUSED. A credit expires as earned points do; a debit beyond the balance
 * is POINTS_INSUFFICIENT.
 */
@Injectable()
export class AdjustPointsUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
    @Inject(LOYALTY_SETTINGS)
    private readonly settings: LoyaltySettingsRepository,
    @Inject(CUSTOMER_LOOKUP) private readonly customers: CustomerLookup,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(command: AdjustPointsCommand): Promise<PointsView> {
    if (!(await this.customers.exists(command.userId)))
      throw new AppError(ErrorCode.NOT_FOUND);
    const now = this.clock.now();
    await this.transactions.run(async () => {
      const key = `admin:${command.idempotencyKey}`;
      const balance = await this.ledger.lockAccount(command.userId);
      const points =
        command.type === 'credit' ? command.points : -command.points;
      const first = await this.ledger.findByKey(key);
      if (first !== null) {
        // The same key with another body: not a retry (QA 7).
        if (
          first.userId !== command.userId ||
          first.points !== points ||
          first.note !== command.reason
        )
          throw new AppError(ErrorCode.IDEMPOTENCY_KEY_REUSED);
        return;
      }
      const { expiryDays } = await this.settings.get();
      const entry = await this.ledger.append(
        {
          userId: command.userId,
          type: command.type === 'credit' ? 'admin_credit' : 'admin_debit',
          points,
          orderId: null,
          note: command.reason,
          expiresAt:
            points > 0
              ? RiyadhCalendar.startOf(
                  RiyadhCalendar.addDays(
                    RiyadhCalendar.dateOf(now),
                    expiryDays,
                  ),
                )
              : null,
          idempotencyKey: key,
        },
        balanceAfter(balance, points),
      );
      await this.audit.write({
        actorId: command.actorId,
        action: LOYALTY_AUDIT_ACTIONS.pointsAdjusted,
        entity: 'points_transaction',
        entityId: entry.id,
        metadata: { userId: command.userId, points, reason: command.reason },
      });
    });
    return readPoints(this.ledger, this.settings, command.userId, now);
  }
}
