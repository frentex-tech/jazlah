/** What the stories module checks about an uploaded file before referring to it. */
export type StoryMediaFile = Readonly<{
  id: string;
  /** The user who uploaded it; null for files the system created. */
  ownerId: string | null;
  purpose: string;
  /** Only a ready file may be referred to. */
  isReady: boolean;
  /** The type read from the file's first bytes; null until ready. */
  contentType: string | null;
  /** A video's length in milliseconds; null for a photo or an unread length. */
  durationMs: number | null;
}>;
