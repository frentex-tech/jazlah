import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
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
import type { AdminSellerApplicationView } from './admin-seller-application-view.type';
import { loadSellerApplicationView } from './load-seller-application-view';

/**
 * An admin approves a pending seller application (contract §5.2): with
 * `users.is_feed_seller = true` in one transaction, the `seller_approved` step, the audit
 * row and `feed_seller_approved`. NOT_FOUND for none; SELLER_APPLICATION_NOT_PENDING
 * `{ status }` once decided, a repeat included. A banned applicant may be approved and
 * stays banned.
 */
@Injectable()
export class ApproveSellerApplicationUseCase {
  constructor(
    @Inject(FEED_SELLER_APPLICATIONS)
    private readonly applications: Pick<
      FeedSellerApplications,
      'lockForWrite' | 'approve' | 'find'
    >,
    @Inject(MODERATION_ACTION_LOG)
    private readonly log: Pick<ModerationActionLog, 'append'>,
    @Inject(MODERATION_NOTICES)
    private readonly notices: Pick<ModerationNotices, 'sellerApproved'>,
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
  ): Promise<AdminSellerApplicationView> {
    const now = this.clock.now();
    await this.transactions.run(async () => {
      const application = await this.applications.lockForWrite(applicationId);
      if (application === null) throw new AppError(ErrorCode.NOT_FOUND);
      if (application.status !== 'pending')
        throw new AppError(ErrorCode.SELLER_APPLICATION_NOT_PENDING, {
          details: { status: application.status },
        });
      await this.applications.approve(applicationId, {
        actorId: adminId,
        at: now,
      });
      const step = await this.log.append({
        kind: 'seller_approved',
        reportId: null,
        subjectType: 'feed_seller_application',
        subjectId: applicationId,
        causedById: null,
        actorId: adminId,
        note: null,
        at: now,
      });
      await this.audit.write({
        actorId: adminId,
        action: MODERATION_AUDIT.sellerApplicationApproved.action,
        entity: MODERATION_AUDIT.sellerApplicationApproved.entity,
        entityId: applicationId,
        entityLabel: application.applicantName,
        metadata: { userId: application.userId },
        ip,
        before: { status: application.status },
        after: { status: 'approved' },
      });
      await this.notices.sellerApproved({
        actionId: step.id,
        userId: application.userId,
        applicationId,
      });
    });
    return loadSellerApplicationView(this.applications, applicationId);
  }
}
