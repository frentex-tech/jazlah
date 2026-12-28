import { Inject, Injectable } from '@nestjs/common';
import { MediaService } from '@modules/media';
import type { ReservedAnimalPhotoFile } from '../domain/reserved-animal-photo-file.type';
import type { ReservedAnimalPhotos } from '../domain/ports/reserved-animal-photos.port';

/** `ReservedAnimalPhotos` on `MediaService`: the file's facts, and a presigned GET per ready photo. */
@Injectable()
export class MediaServiceReservedAnimalPhotos implements ReservedAnimalPhotos {
  constructor(
    @Inject(MediaService)
    private readonly media: Pick<MediaService, 'findFiles' | 'getDownloadLink'>,
  ) {}

  async findFile(id: string): Promise<ReservedAnimalPhotoFile | null> {
    const [file] = await this.media.findFiles([id]);
    return file === undefined
      ? null
      : {
          id: file.id,
          ownerId: file.ownerId,
          purpose: file.purpose,
          isReady: file.status === 'ready',
        };
  }

  async linksOf(ids: readonly string[]): Promise<ReadonlyMap<string, string>> {
    const ready = (await this.media.findFiles(ids)).filter(
      (file) => file.status === 'ready',
    );
    const links = await Promise.all(
      ready.map(
        async (file) =>
          [file.id, (await this.media.getDownloadLink(file.id)).url] as const,
      ),
    );
    return new Map(links);
  }
}
