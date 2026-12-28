import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { SendVisitRemindersUseCase } from './application/send-visit-reminders.use-case';

/** Sends the 24 h and 2 h visit reminders (outbox keys per booking, so a retry is harmless). */
@Processor(QUEUE_NAMES.visitReminders)
export class VisitRemindersProcessor extends JobProcessor {
  constructor(private readonly run: SendVisitRemindersUseCase) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.run.execute();
  }
}
