import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { OutboxStore } from '@infra/database/outbox-store';
import { buildJobId } from '@infra/queue/build-job-id';
import { DEFAULT_JOB_OPTIONS } from '@infra/queue/default-job-options.constants';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import {
  VENDOR_APPLICATION_REPOSITORY,
  type VendorApplicationRepository,
} from '../domain/ports/vendor-application.repository.port';
import type { VendorApplicationMessageChannel } from './vendor-application-message-channel.type';
import { VENDOR_APPLICATION_MESSAGE_PAYLOAD } from './vendor-application-message-payload.schema';
import { VENDOR_APPLICATION_MESSAGES } from './vendor-application-messages.constants';

/**
 * Turns each pending vendor application message (an outbox entry, written in the submit
 * or review transaction) into its send jobs, then completes the entry (vendor-emails.md
 * §7): a `mail` job when the application has a contact email, an `sms` job when it was
 * approved. The job ids come from the entry, so a rerun before the entry is completed
 * adds nothing twice while the jobs are kept (a day once sent, 14 days once failed:
 * DEFAULT_JOB_OPTIONS). Completed with no job: a malformed entry (logged) and an
 * application no longer there (erased with its account).
 */
@Injectable()
export class RelayVendorApplicationMessagesUseCase {
  private readonly logger = new Logger(
    RelayVendorApplicationMessagesUseCase.name,
  );

  constructor(
    @Inject(OutboxStore)
    private readonly outbox: Pick<OutboxStore, 'pending' | 'complete'>,
    @Inject(VENDOR_APPLICATION_REPOSITORY)
    private readonly applications: VendorApplicationRepository,
    @InjectQueue(QUEUE_NAMES.vendorApplicationMessages)
    private readonly queue: Pick<Queue, 'add'>,
  ) {}

  async execute(): Promise<void> {
    for (const row of await this.outbox.pending(
      VENDOR_APPLICATION_MESSAGES.topic,
    )) {
      const parsed = VENDOR_APPLICATION_MESSAGE_PAYLOAD.safeParse(row.payload);
      if (!parsed.success) {
        this.logger.error(
          { outboxId: row.id },
          'Malformed vendor application message',
        );
      } else {
        const application = await this.applications.findById(
          parsed.data.applicationId,
        );
        if (application?.details.contactEmail != null) {
          await this.enqueue(row.id, 'mail');
        }
        if (application !== null && parsed.data.kind === 'approved') {
          await this.enqueue(row.id, 'sms');
        }
      }
      await this.outbox.complete(row.id);
    }
  }

  private async enqueue(
    outboxId: string,
    channel: VendorApplicationMessageChannel,
  ): Promise<void> {
    await this.queue.add(
      channel,
      { outboxId },
      {
        ...DEFAULT_JOB_OPTIONS,
        jobId: buildJobId(
          VENDOR_APPLICATION_MESSAGES.jobIdOperation,
          outboxId,
          channel,
        ),
      },
    );
  }
}
