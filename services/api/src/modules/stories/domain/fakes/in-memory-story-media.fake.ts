import type { StoryMedia } from '../ports/story-media.port';
import type { StoryMediaFile } from '../story-media-file.type';

/** StoryMedia in memory (unit tests only): a ready file's URL is `https://cdn.test/<id>`. */
export class InMemoryStoryMedia implements StoryMedia {
  files: readonly StoryMediaFile[] = [];

  findFile(id: string): Promise<StoryMediaFile | null> {
    return Promise.resolve(this.files.find((file) => file.id === id) ?? null);
  }

  publicUrls(ids: readonly string[]): Promise<ReadonlyMap<string, string>> {
    return Promise.resolve(
      new Map(
        this.files
          .filter((file) => file.isReady && ids.includes(file.id))
          .map((file) => [file.id, `https://cdn.test/${file.id}`]),
      ),
    );
  }
}
