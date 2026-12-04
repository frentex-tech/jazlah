import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { MediaFile } from '@modules/media';

/** Proof is private, ready, server-checked and owned by the acting uploader. */
export function validateFreshnessFiles(
  files: readonly MediaFile[],
  mediaIds: readonly string[],
  vetStampMediaId: string | undefined,
  ownerId: string,
  organisationId: string,
): void {
  if (vetStampMediaId !== undefined && mediaIds.includes(vetStampMediaId))
    throw new AppError(ErrorCode.BAD_REQUEST);
  const ids = [
    ...mediaIds,
    ...(vetStampMediaId === undefined ? [] : [vetStampMediaId]),
  ];
  for (const id of ids) {
    const file = files.find((candidate) => candidate.id === id);
    if (
      file === undefined ||
      file.ownerId !== ownerId ||
      file.organisationId !== organisationId
    )
      throw new AppError(ErrorCode.MEDIA_NOT_FOUND);
    if (file.status !== 'ready') throw new AppError(ErrorCode.MEDIA_NOT_READY);
    const stamp = id === vetStampMediaId;
    const purpose = stamp ? 'freshness.vet-stamp' : 'freshness.media';
    if (file.purpose !== purpose || file.visibility !== 'private')
      throw new AppError(ErrorCode.MEDIA_NOT_FOUND);
    const video =
      file.contentType === 'video/mp4' ||
      file.contentType === 'video/quicktime';
    const image = ['image/jpeg', 'image/png', 'image/webp'].includes(
      file.contentType ?? '',
    );
    if ((!image && !video) || (stamp && !image))
      throw new AppError(ErrorCode.MEDIA_CONTENT_TYPE_NOT_ALLOWED);
    const max = (stamp ? 5 : 30) * 1024 * 1024;
    if (file.sizeBytes === null || file.sizeBytes <= 0 || file.sizeBytes > max)
      throw new AppError(ErrorCode.MEDIA_UPLOAD_REJECTED, {
        details: { reason: 'TOO_LARGE' },
      });
    if (
      video &&
      (file.durationMs == null ||
        file.durationMs <= 0 ||
        file.durationMs > 30000)
    )
      throw new AppError(ErrorCode.MEDIA_UPLOAD_REJECTED, {
        details: { reason: 'VIDEO_DURATION_INVALID' },
      });
  }
}
