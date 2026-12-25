import type { ChatFeatures } from '../ports/chat-features.port';

/** ChatFeatures with switches, both on (unit tests only). */
export class FixedChatFeatures implements ChatFeatures {
  chat = true;
  feed = true;

  isEnabled(feature: 'chat' | 'feed'): Promise<boolean> {
    return Promise.resolve(this[feature]);
  }
}
