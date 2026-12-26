import { Processor } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { JobProcessor } from '@infra/queue/job-processor';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import { SendChatPushUseCase } from './application/send-chat-push.use-case';
import { CHAT_PUSH_JOB_SCHEMA } from './infrastructure/chat-push-job.schema';

/**
 * Sends a new message's push (`SendChatPushUseCase`). Jobs are keyed per message, so one
 * message adds one job; a retry may push again (a duplicate stacks in the same thread).
 */
@Processor(QUEUE_NAMES.chatPush)
export class ChatPushProcessor extends JobProcessor {
  constructor(private readonly push: SendChatPushUseCase) {
    super();
  }

  protected async handle(
    job: Job<unknown>,
    signal: AbortSignal,
  ): Promise<void> {
    await this.push.execute(
      CHAT_PUSH_JOB_SCHEMA.parse(job.data).messageId,
      signal,
    );
  }
}
