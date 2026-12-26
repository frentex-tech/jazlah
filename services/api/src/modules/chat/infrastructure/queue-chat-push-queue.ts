import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { buildJobId } from '@infra/queue/build-job-id';
import { DEFAULT_JOB_OPTIONS } from '@infra/queue/default-job-options.constants';
import { QUEUE_NAMES } from '@infra/queue/queue-names.constants';
import type { ChatPushQueue } from '../domain/ports/chat-push-queue.port';

/** `ChatPushQueue` on the `chat-push` queue, keyed by the message (`chat-push.<messageId>`), so one push job per message. */
@Injectable()
export class QueueChatPushQueue implements ChatPushQueue {
  constructor(
    @InjectQueue(QUEUE_NAMES.chatPush) private readonly queue: Queue,
  ) {}

  async enqueue(messageId: string): Promise<void> {
    await this.queue.add(
      'send-chat-push',
      { messageId },
      { ...DEFAULT_JOB_OPTIONS, jobId: buildJobId('chat-push', messageId) },
    );
  }
}
