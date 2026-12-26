import type { ChatPush } from '../chat-push.type';
import type { ChatPushSender } from '../ports/chat-push-sender.port';

/** ChatPushSender with set tokens, recording what it sends (unit tests only). */
export class RecordedChatPushSender implements ChatPushSender {
  tokens = new Map<string, string[]>();
  sent: ChatPush[] = [];

  tokensOf(userId: string): Promise<readonly string[]> {
    return Promise.resolve(this.tokens.get(userId) ?? []);
  }

  send(push: ChatPush): Promise<void> {
    this.sent.push(push);
    return Promise.resolve();
  }
}
