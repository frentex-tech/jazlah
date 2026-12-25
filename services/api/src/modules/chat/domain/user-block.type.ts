/** `blockerId` blocked `blockedId` (chat.md §7); the pair is blocked both ways while it exists. */
export type UserBlock = Readonly<{
  id: string;
  blockerId: string;
  blockedId: string;
  createdAt: Date;
}>;
