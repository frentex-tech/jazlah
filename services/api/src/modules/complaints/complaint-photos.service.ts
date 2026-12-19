import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { MediaService } from '@modules/media';

/** The purpose of a complaint's photos (UPLOAD_PURPOSES). */
const PURPOSE = 'complaint.photo';

/**
 * A complaint's photos: private `complaint.photo` uploads, checked to be the
 * customer's own and confirmed, and shown through short-lived links only to the
 * customer and admins.
 */
@Injectable()
export class ComplaintPhotosService {
  constructor(private readonly media: MediaService) {}

  /** VALIDATION_FAILED on `mediaIds` unless every id is the customer's confirmed complaint photo. */
  async assertUsable(ids: readonly string[], userId: string): Promise<void> {
    const files = await this.media.findFiles(ids);
    const usable = files.filter(
      (file) =>
        file.ownerId === userId &&
        file.purpose === PURPOSE &&
        file.status === 'ready',
    );
    if (usable.length !== ids.length) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'mediaIds', constraints: ['isComplaintPhoto'] }],
      });
    }
  }

  /** Short-lived links to the photos, in their order. */
  async linksOf(ids: readonly string[]): Promise<string[]> {
    const links = await Promise.all(
      ids.map((id) => this.media.getDownloadLink(id)),
    );
    return links.map((link) => link.url);
  }
}
