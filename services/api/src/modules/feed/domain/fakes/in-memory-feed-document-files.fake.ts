import type { FeedDocumentFile } from '../feed-document-file.type';
import type { FeedDocumentFiles } from '../ports/feed-document-files.port';

/** FeedDocumentFiles in memory (unit tests only). */
export class InMemoryFeedDocumentFiles implements FeedDocumentFiles {
  constructor(public files: FeedDocumentFile[] = []) {}

  find(id: string): Promise<FeedDocumentFile | null> {
    return Promise.resolve(this.files.find((file) => file.id === id) ?? null);
  }
}
