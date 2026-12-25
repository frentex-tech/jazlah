/** Where an image message's file is read: a signed GET URL (chat.md §8). */
export type ChatImageLink = Readonly<{
  url: string;
  /** When a signed URL stops working; null for a stable URL. */
  expiresAt: Date | null;
  contentType: string | null;
}>;
