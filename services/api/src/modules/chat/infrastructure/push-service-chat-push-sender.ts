import { Injectable } from '@nestjs/common';
import { PushService } from '@integrations/push';
import { DevicesService } from '@modules/notifications';
import type { ChatPush } from '../domain/chat-push.type';
import type { ChatPushSender } from '../domain/ports/chat-push-sender.port';

/**
 * `ChatPushSender` on the devices (notifications module) and PushService: route `chat` with
 * the conversation id, one thread per conversation (`chat:{id}`, chat.md §10). Results per
 * token are not acted on: DevicesService offers no removal of dead tokens yet.
 */
@Injectable()
export class PushServiceChatPushSender implements ChatPushSender {
  constructor(
    private readonly devices: DevicesService,
    private readonly push: PushService,
  ) {}

  tokensOf(userId: string): Promise<readonly string[]> {
    return this.devices.pushTokensOf(userId);
  }

  async send(push: ChatPush, signal: AbortSignal): Promise<void> {
    await this.push.send(
      {
        notificationId: push.messageId,
        destinations: push.destinations,
        title: push.title,
        body: push.body,
        threadKey: `chat:${push.conversationId}`,
        data: { route: 'chat', id: push.conversationId },
      },
      signal,
    );
  }
}
