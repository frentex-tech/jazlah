import type { ReservedAnimalPhotoFile } from '../reserved-animal-photo-file.type';
import type { ReservedAnimalPhotos } from '../ports/reserved-animal-photos.port';

/** ReservedAnimalPhotos over fixed files (unit tests only); a ready file's link is `signed:<id>`. */
export class FixedReservedAnimalPhotos implements ReservedAnimalPhotos {
  readonly files: ReservedAnimalPhotoFile[] = [];

  findFile(id: string): Promise<ReservedAnimalPhotoFile | null> {
    return Promise.resolve(this.files.find((f) => f.id === id) ?? null);
  }

  linksOf(ids: readonly string[]): Promise<ReadonlyMap<string, string>> {
    return Promise.resolve(
      new Map(
        this.files
          .filter((f) => f.isReady && ids.includes(f.id))
          .map((f) => [f.id, `signed:${f.id}`]),
      ),
    );
  }
}
