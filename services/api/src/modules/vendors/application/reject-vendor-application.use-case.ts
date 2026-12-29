import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  VENDOR_APPLICATION_REPOSITORY,
  type VendorApplicationRepository,
} from '../domain/ports/vendor-application.repository.port';
import type { VendorApplication } from '../domain/vendor-application.entity';
import { VendorApplicationReviewMachine } from '../domain/vendor-application-review.state-machine';
import { VENDOR_AUDIT } from '../domain/vendor-audit-actions.constants';
import type { ReviewVendorApplicationInput } from './review-vendor-application-input.type';
import { VENDOR_APPLICATION_MESSAGES } from './vendor-application-messages.constants';

/**
 * An admin rejects a pending application with a reason the applicant sees. One
 * transaction: the conditional update from pending (NOT_FOUND, or
 * VENDOR_APPLICATION_NOT_PENDING when it was already reviewed), the audit entry and the
 * `rejected` email (outbox). The applicant may then apply again.
 */
@Injectable()
export class RejectVendorApplicationUseCase {
  constructor(
    @Inject(VENDOR_APPLICATION_REPOSITORY)
    private readonly applications: VendorApplicationRepository,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(OutboxWriter) private readonly outbox: Pick<OutboxWriter, 'write'>,
  ) {}

  async execute(
    input: ReviewVendorApplicationInput & { reason: string },
  ): Promise<VendorApplication> {
    return this.transactions.run(async () => {
      const found = await this.applications.findById(input.applicationId);
      if (found === null) {
        throw new AppError(ErrorCode.NOT_FOUND);
      }
      VendorApplicationReviewMachine.assertCanMove(found.status, 'rejected');
      const application = await this.applications.markRejected(
        input.applicationId,
        input.reviewerId,
        input.reason,
      );
      if (application === null) {
        throw new AppError(ErrorCode.VENDOR_APPLICATION_NOT_PENDING);
      }
      await this.audit.write({
        actorId: input.reviewerId,
        ...VENDOR_AUDIT.applicationRejected,
        entityId: application.id,
      });
      // The `rejected` email, sent after the commit (vendor-emails.md §7).
      await this.outbox.write(
        `vendor-application:${application.id}:rejected`,
        VENDOR_APPLICATION_MESSAGES.topic,
        { applicationId: application.id, kind: 'rejected' },
      );
      return application;
    });
  }
}
