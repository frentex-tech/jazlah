/** Who blocked whom, as one user sees it (chat.md §3.1). */
export type BlockDirection = Readonly<{
  blockedByMe: boolean;
  blockedMe: boolean;
}>;
