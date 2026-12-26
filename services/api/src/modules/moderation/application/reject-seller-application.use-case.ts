import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { checkDecisionReason } from '../domain/check-decision-reason';
import { MODERATION_AUDIT } from '../domain/moderation-audit-actions.constants';
import {
  FEED_SELLER_APPLICATIONS,
  type FeedSellerApplications,
} from '../domain/ports/feed-seller-applications.port';
import {
  MODERATION_ACTION_LOG,
  type ModerationActionLog,
} from '../domain/ports/moderation-action-log.port';
import {
  MODERATION_NOTICES,
  type ModerationNotices,
} from '../domain/ports/moderation-notices.port';
import type { SellerRejectionReason } from '../domain/seller-rejection-reason.type';
import { toModerationNote } from '../domain/to-moderation-note';
import type { AdminSellerApplicationView } from './admin-seller-application-view.type';
import { loadSellerApplicationView } from './load-seller-application-view';

/**
 * An admin rejects a pending seller application (contract §5.2) with a reason code and a
 * note (§3.5: required with `other`, at most 500 characters): the `seller_rejected` step,
 * the audit row and `feed_seller_rejected`, in one transaction. NOT_FOUND for none;
 * SELLER_APPLICATION_NOT_PENDING `{ status }` once decided.
 */
@Injectable()
export class RejectSellerApplicationUseCase {
  constructor(
    @Inject(FEED_SELLER_APPLICATIONS)
    private readonly applications: Pick<
      FeedSellerApplications,
      'lockForWrite' | 'reject' | 'find'
    >,
    @Inject(MODERATION_ACTION_LOG)
    private readonly log: Pick<ModerationActionLog, 'append'>,
    @Inject(MODERATION_NOTICES)
    private readonly notices: Pick<ModerationNotices, 'sellerRejected'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    adminId: string,
    ip: string | null,
    applicationId: string,
    reason: Readonly<{
      reasonCode: SellerRejectionReason;
      note: string | null;
    }>,
  ): Promise<AdminSellerApplicationView> {
    const details = checkDecisionReason(reason);
    if (details.length > 0)
      throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
    const note = toModerationNote(reason.note);
    const now = this.clock.now();
    await this.transactions.run(async () => {
      const application = await this.applications.lockForWrite(applicationId);
      if (application === null) throw new AppError(ErrorCode.NOT_FOUND);
      if (application.status !== 'pending')
        throw new AppError(ErrorCode.SELLER_APPLICATION_NOT_PENDING, {
          details: { status: application.status },
        });
      await this.applications.reject(applicationId, {
        reasonCode: reason.reasonCode,
        note,
        actorId: adminId,
        at: now,
      });
      const step = await this.log.append({
        kind: 'seller_rejected',
        reportId: null,
        subjectType: 'feed_seller_application',
        subjectId: applicationId,
        causedById: null,
        actorId: adminId,
        note,
        at: now,
      });
      await this.audit.write({
        actorId: adminId,
        action: MODERATION_AUDIT.sellerApplicationRejected.action,
        entity: MODERATION_AUDIT.sellerApplicationRejected.entity,
        entityId: applicationId,
        entityLabel: application.applicantName,
        metadata: { userId: application.userId, reason: reason.reasonCode },
        ip,
        before: { status: application.status },
        after: { status: 'rejected', reason: reason.reasonCode, note },
      });
      await this.notices.sellerRejected({
        actionId: step.id,
        userId: application.userId,
        applicationId,
      });
    });
    return loadSellerApplicationView(this.applications, applicationId);
  }
}
