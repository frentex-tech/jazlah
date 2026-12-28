import { Inject, Injectable, Logger } from '@nestjs/common';
import { UnrecoverableError } from 'bullmq';
import { vendorsConfig } from '@config/vendors.config';
import type { VendorsConfig } from '@config/vendors-config.type';
import { OutboxStore } from '@infra/database/outbox-store';
import { buildJobId } from '@infra/queue/build-job-id';
import { MailError, MailNotSentError, MailService } from '@integrations/mail';
import { SmsError, SmsNotSentError, SmsService } from '@integrations/sms';
import { formatVendorApplicationNumber } from '../domain/format-vendor-application-number';
import {
  APPLICANT_ACCOUNTS,
  type ApplicantAccounts,
} from '../domain/ports/applicant-accounts.port';
import {
  VENDOR_APPLICATION_REPOSITORY,
  type VendorApplicationRepository,
} from '../domain/ports/vendor-application.repository.port';
import { renderVendorApplicationEmail } from '../domain/render-vendor-application-email';
import { renderVendorApplicationSms } from '../domain/render-vendor-application-sms';
import type { VendorApplicationMessageChannel } from './vendor-application-message-channel.type';
import { VENDOR_APPLICATION_MESSAGE_PAYLOAD } from './vendor-application-message-payload.schema';
import { VENDOR_APPLICATION_MESSAGES } from './vendor-application-messages.constants';

/**
 * Sends one vendor application message on one channel (vendor-emails.md §5 to §7): reads
 * the application now (number, names, contact email, rejection reason; the commission
 * is the one the approval wrote), renders the template and sends it. The email's
 * idempotency key is its job id, so a retried job is one email at the provider.
 *
 * Nothing is sent, and the job completes, when the entry is malformed (logged), the
 * application or the applicant's account is gone (an account deletion), or the
 * application has no contact email. A retryable provider failure is thrown for the queue
 * to retry; a non-retryable one ends the job at once (UnrecoverableError). Failures are
 * logged with the application id only: never the address, phone or text. The
 * application itself is never touched.
 */
@Injectable()
export class SendVendorApplicationMessageUseCase {
  private readonly logger = new Logger(
    SendVendorApplicationMessageUseCase.name,
  );

  constructor(
    @Inject(OutboxStore) private readonly outbox: Pick<OutboxStore, 'find'>,
    @Inject(VENDOR_APPLICATION_REPOSITORY)
    private readonly applications: VendorApplicationRepository,
    @Inject(APPLICANT_ACCOUNTS) private readonly accounts: ApplicantAccounts,
    @Inject(MailService) private readonly mail: Pick<MailService, 'send'>,
    @Inject(SmsService) private readonly sms: Pick<SmsService, 'send'>,
    @Inject(vendorsConfig.KEY)
    private readonly config: Pick<VendorsConfig, 'dashboardPublicBaseUrl'>,
  ) {}

  async execute(
    outboxId: string,
    channel: VendorApplicationMessageChannel,
  ): Promise<void> {
    const parsed = VENDOR_APPLICATION_MESSAGE_PAYLOAD.safeParse(
      (await this.outbox.find(outboxId))?.payload,
    );
    if (!parsed.success) {
      this.logger.error({ outboxId }, 'Malformed vendor application message');
      return;
    }
    const message = parsed.data;
    const application = await this.applications.findById(message.applicationId);
    if (application === null) return;
    const number = formatVendorApplicationNumber(application.number);
    const email = application.details.contactEmail;
    try {
      if (channel === 'mail') {
        if (email === null) return;
        const rendered = renderVendorApplicationEmail({
          number,
          businessName: application.details.name,
          dashboardBaseUrl: this.config.dashboardPublicBaseUrl,
          ...(message.kind === 'rejected'
            ? {
                kind: 'rejected' as const,
                note: application.rejectionReason ?? '',
              }
            : message),
        });
        await this.mail.send({
          to: email,
          ...rendered,
          idempotencyKey: buildJobId(
            VENDOR_APPLICATION_MESSAGES.jobIdOperation,
            outboxId,
            channel,
          ),
        });
      } else {
        const phone = await this.accounts.phoneOf(application.applicantId);
        if (phone === null) return;
        await this.sms.send({
          to: phone,
          text: renderVendorApplicationSms(number, email !== null),
        });
      }
    } catch (error) {
      const final =
        (error instanceof MailError ||
          error instanceof MailNotSentError ||
          error instanceof SmsError ||
          error instanceof SmsNotSentError) &&
        !error.retryable;
      this.logger.warn(
        {
          applicationId: application.id,
          kind: message.kind,
          channel,
          retryable: !final,
        },
        'Vendor application message not sent',
      );
      throw final && error instanceof Error
        ? new UnrecoverableError(error.message)
        : error;
    }
  }
}
