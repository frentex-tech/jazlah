/** Whether two users blocked each other (chat.md §7). Chat provides it on UserBlock; feed consumes it. */
export interface UserBlockReader {
  /** The block direction as seen by `viewerId`; both false when neither blocked the other. */
  between(
    viewerId: string,
    otherId: string,
  ): Promise<{ blockedByMe: boolean; blockedMe: boolean }>;
  /** The users `viewerId` blocked (not those who blocked them): feed's signed-in lists leave their posts out. */
  blockedBy(viewerId: string): Promise<readonly string[]>;
}

export const USER_BLOCK_READER = Symbol('USER_BLOCK_READER');
