import type { ChatImageLink } from '../chat-image-link.type';
import type { ChatMediaFile } from '../chat-media-file.type';

/** Injection token of the ChatMedia port. */
export const CHAT_MEDIA = Symbol('CHAT_MEDIA');

/** Uploaded files (the media module). */
export interface ChatMedia {
  /** The file with this id; null for none. */
  findFile(id: string): Promise<ChatMediaFile | null>;

  /** A fresh read link of each ready file, by id (signed for a private file). */
  links(ids: readonly string[]): Promise<ReadonlyMap<string, ChatImageLink>>;
}
