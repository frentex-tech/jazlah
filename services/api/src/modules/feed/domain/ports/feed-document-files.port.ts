import type { FeedDocumentFile } from '../feed-document-file.type';

export const FEED_DOCUMENT_FILES = Symbol('FEED_DOCUMENT_FILES');

/** The uploaded files a seller application refers to (the media module). */
export interface FeedDocumentFiles {
  /** The file with this id, or null. */
  find(id: string): Promise<FeedDocumentFile | null>;
}
