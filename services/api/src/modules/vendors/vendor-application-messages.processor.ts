import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { z } from 'zod';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { RelayVendorApplicationMessagesUseCase } from './application/relay-vendor-application-messages.use-case';
import { SendVendorApplicationMessageUseCase } from './application/send-vendor-application-message.use-case';
import { VENDOR_APPLICATION_MESSAGES } from './application/vendor-application-messages.constants';

const SEND_JOB = z.object({
  channel: z.enum(['mail', 'sms']),
  data: z.object({ outboxId: z.uuid() }),
});

/**
 * The vendor application messages queue: the scheduled relay
 * (`VENDOR_APPLICATION_MESSAGES.job`) and the `mail` and `sms` send jobs it adds.
 */
@Processor(QUEUE_NAMES.vendorApplicationMessages)
export class VendorApplicationMessagesProcessor extends JobProcessor {
  constructor(
    private readonly relay: RelayVendorApplicationMessagesUseCase,
    private readonly send: SendVendorApplicationMessageUseCase,
  ) {
    super();
  }

  protected async handle(job: Job<unknown>): Promise<void> {
    if (job.name === VENDOR_APPLICATION_MESSAGES.job.jobName) {
      await this.relay.execute();
      return;
    }
    const { channel, data } = SEND_JOB.parse({
      channel: job.name,
      data: job.data,
    });
    await this.send.execute(data.outboxId, channel);
  }
}
