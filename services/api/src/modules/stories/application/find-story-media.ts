import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { StoryMedia } from '../domain/ports/story-media.port';
import type { StoryMediaFile } from '../domain/story-media-file.type';
import { STORY_MEDIA_PURPOSE } from '../domain/story-media-purpose.constants';

/** The user's own ready `stories.media` upload: MEDIA_NOT_FOUND for another file, MEDIA_NOT_READY before it is confirmed. */
export async function findStoryMedia(
  media: StoryMedia,
  mediaId: string,
  userId: string,
): Promise<StoryMediaFile> {
  const file = await media.findFile(mediaId);
  if (
    file === null ||
    file.ownerId !== userId ||
    file.purpose !== STORY_MEDIA_PURPOSE
  ) {
    throw new AppError(ErrorCode.MEDIA_NOT_FOUND, { details: { mediaId } });
  }
  if (!file.isReady) {
    throw new AppError(ErrorCode.MEDIA_NOT_READY, { details: { mediaId } });
  }
  return file;
}
