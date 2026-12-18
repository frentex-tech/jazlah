import { Injectable } from '@nestjs/common';
import { MediaService } from '@modules/media';
import type { CharityProofFile } from '../domain/charity-proof-file.type';
import type { CharityProofFiles } from '../domain/ports/charity-proof-files.port';

/** Charity's view of the uploaded proof files, through MediaService. */
@Injectable()
export class MediaServiceCharityProofFiles implements CharityProofFiles {
  constructor(private readonly media: MediaService) {}

  async find(ids: readonly string[]): Promise<CharityProofFile[]> {
    const [files, urls] = await Promise.all([
      this.media.findFiles(ids),
      this.media.getPublicUrls(ids),
    ]);
    return files.map((file) => ({
      id: file.id,
      purpose: file.purpose,
      isReady: file.status === 'ready',
      contentType: file.contentType,
      url: urls.get(file.id) ?? null,
    }));
  }
}
