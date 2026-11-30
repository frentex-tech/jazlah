import type { StoryMediaFile } from '../story-media-file.type';

/** Injection token of the StoryMedia port. */
export const STORY_MEDIA = Symbol('STORY_MEDIA');

/** The uploaded files stories show, and the stores' logos (the media module). */
export interface StoryMedia {
  /** The file with this id; null for none. */
  findFile(id: string): Promise<StoryMediaFile | null>;

  /** The public URL of each ready public file among `ids`, by id; no storage call. */
  publicUrls(ids: readonly string[]): Promise<ReadonlyMap<string, string>>;
}
