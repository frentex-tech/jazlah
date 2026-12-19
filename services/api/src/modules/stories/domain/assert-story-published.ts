import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Story } from './story.type';

/** Only an approved story can be hidden: NOT_FOUND for none, STORY_NOT_PUBLISHED otherwise. */
export function assertStoryPublished(
  story: Story | null,
): asserts story is Story {
  if (story === null) {
    throw new AppError(ErrorCode.NOT_FOUND);
  }
  if (story.status !== 'approved') {
    throw new AppError(ErrorCode.STORY_NOT_PUBLISHED, {
      details: { status: story.status },
    });
  }
}
