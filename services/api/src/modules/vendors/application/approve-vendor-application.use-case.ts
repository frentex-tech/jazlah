import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  VENDOR_ACCESS,
  type VendorAccess,
} from '../domain/ports/vendor-access.port';
import {
  VENDOR_APPLICATION_REPOSITORY,
  type VendorApplicationRepository,
} from '../domain/ports/vendor-application.repository.port';
import {
  VENDOR_COMMISSION_HISTORY,
  type VendorCommissionHistory,
} from '../domain/ports/vendor-commission-history.port';
import {
  VENDOR_REPOSITORY,
  type VendorRepository,
} from '../domain/ports/vendor.repository.port';
import { Vendor } from '../domain/vendor.entity';
import { VendorApplicationReviewMachine } from '../domain/vendor-application-review.state-machine';
import { VENDOR_AUDIT } from '../domain/vendor-audit-actions.constants';
import type { ReviewVendorApplicationInput } from './review-vendor-application-input.type';
import { VENDOR_APPLICATION_MESSAGES } from './vendor-application-messages.constants';

/**
 * An admin approves a pending application with a commission (FR-ADM-04). One
 * transaction, nothing outside the database inside it:
 *
 * 1. The application must exist (NOT_FOUND) and be pending; the change is a conditional
 *    update from pending, so of two approvals at once only one updates the row and the
 *    other gets VENDOR_APPLICATION_NOT_PENDING: one vendor is ever created.
 * 2. No vendor holds its commercial registration number (VENDOR_CR_EXISTS: another
 *    application with the same number was approved first); the unique index
 *    `vendors_commercial_registration_number_key` is the backstop. Then the vendor is
 *    created from the application, with the commission and its first history entry.
 * 3. The applicant is granted vendor access for it (VENDOR_ACCESS_ALREADY_HELD if
 *    they came to work for another vendor after applying).
 * 4. The audit entry is written, and the `approved` email and SMS are queued (outbox).
 *
 * Any failure rolls all of it back: the application stays pending.
 */
@Injectable()
export class ApproveVendorApplicationUseCase {
  constructor(
    @Inject(VENDOR_APPLICATION_REPOSITORY)
    private readonly applications: VendorApplicationRepository,
    @Inject(VENDOR_REPOSITORY) private readonly vendors: VendorRepository,
    @Inject(VENDOR_COMMISSION_HISTORY)
    private readonly history: VendorCommissionHistory,
    @Inject(VENDOR_ACCESS) private readonly access: VendorAccess,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    // Narrowed to what is used, so a unit test passes a plain object.
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(OutboxWriter) private readonly outbox: Pick<OutboxWriter, 'write'>,
  ) {}

  async execute(
    input: ReviewVendorApplicationInput & { commissionBasisPoints: number },
  ): Promise<Vendor> {
    Vendor.assertCommission(input.commissionBasisPoints);
    return this.transactions.run(async () => {
      const found = await this.applications.findById(input.applicationId);
      if (found === null) {
        throw new AppError(ErrorCode.NOT_FOUND);
      }
      VendorApplicationReviewMachine.assertCanMove(found.status, 'approved');
      const application = await this.applications.markApproved(
        input.applicationId,
        input.reviewerId,
      );
      if (application === null) {
        throw new AppError(ErrorCode.VENDOR_APPLICATION_NOT_PENDING);
      }
      if (
        await this.vendors.existsWithRegistration(
          application.details.commercialRegistrationNumber,
        )
      ) {
        throw new AppError(ErrorCode.VENDOR_CR_EXISTS);
      }
      // Two approvals of one number at the same moment both pass this read; the unique
      // index refuses the second, mapped to VENDOR_CR_EXISTS by the repository.
      const vendor = await this.vendors.createFromApplication(
        application,
        input.commissionBasisPoints,
      );
      await this.history.record({
        vendorId: vendor.id,
        commissionBasisPoints: input.commissionBasisPoints,
        previousCommissionBasisPoints: null,
        changedById: input.reviewerId,
      });
      await this.access.grant(application.applicantId, vendor.id);
      await this.audit.write({
        actorId: input.reviewerId,
        ...VENDOR_AUDIT.applicationApproved,
        entityId: application.id,
        metadata: {
          vendorId: vendor.id,
          commissionBasisPoints: input.commissionBasisPoints,
        },
      });
      // The `approved` email and SMS, sent after the commit (vendor-emails.md §7).
      await this.outbox.write(
        `vendor-application:${application.id}:approved`,
        VENDOR_APPLICATION_MESSAGES.topic,
        {
          applicationId: application.id,
          kind: 'approved',
          commissionBasisPoints: String(input.commissionBasisPoints),
        },
      );
      return vendor;
    });
  }
}
