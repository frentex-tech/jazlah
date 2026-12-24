import { Processor } from '@nestjs/bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { SendOccasionRemindersUseCase } from './application/send-occasion-reminders.use-case';

/** Sends the 3-day and 1-day event reminders (keyed by request and event day, so a retry is harmless). */
@Processor(QUEUE_NAMES.occasionReminders)
export class OccasionRemindersProcessor extends JobProcessor {
  constructor(private readonly send: SendOccasionRemindersUseCase) {
    super();
  }

  protected async handle(): Promise<void> {
    await this.send.execute();
  }
}
