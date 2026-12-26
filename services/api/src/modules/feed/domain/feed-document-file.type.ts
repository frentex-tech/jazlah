/** What the feed checks about an uploaded file before an application refers to it. */
export interface FeedDocumentFile {
  id: string;
  /** The user who uploaded it; null for files the system created. */
  ownerId: string | null;
  purpose: string;
  /** Only a ready file may be referred to. */
  isReady: boolean;
}
