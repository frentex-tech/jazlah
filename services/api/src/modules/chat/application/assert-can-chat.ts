/**
 * The account check open and send make before their own rules (chat.md §9). Nothing yet:
 * moderation (#150) adds the `feedBanned` check here, answering 403 FEED_BANNED.
 */
export function assertCanChat(userId: string): Promise<void> {
  void userId;
  return Promise.resolve();
}
