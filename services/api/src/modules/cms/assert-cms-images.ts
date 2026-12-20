import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { MediaService } from '@modules/media';

/**
 * Checks the images a banner or pop-up refers to: each a `cms.image` upload (by any
 * admin) that is confirmed. Unknown or another purpose: MEDIA_NOT_FOUND; not confirmed:
 * MEDIA_NOT_READY; both with `details.mediaId`.
 */
export async function assertCmsImages(
  media: MediaService,
  ids: readonly string[],
): Promise<void> {
  if (ids.length === 0) {
    return;
  }
  const files = await media.findFiles(ids);
  for (const id of ids) {
    const file = files.find((found) => found.id === id);
    if (file === undefined || file.purpose !== 'cms.image') {
      throw new AppError(ErrorCode.MEDIA_NOT_FOUND, {
        details: { mediaId: id },
      });
    }
    if (file.status !== 'ready') {
      throw new AppError(ErrorCode.MEDIA_NOT_READY, {
        details: { mediaId: id },
      });
    }
  }
}
