/** A block as its blocker sees it (chat.md §7). */
export type UserBlockView = Readonly<{
  userId: string;
  name: string | null;
  blocked: boolean;
  /** The first block's time; null when not blocked. */
  blockedAt: Date | null;
}>;
