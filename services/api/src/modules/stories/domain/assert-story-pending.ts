import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Story } from './story.type';

/** Only a pending story can be reviewed: NOT_FOUND for none, STORY_ALREADY_REVIEWED once approved or rejected. */
export function assertStoryPending(
  story: Story | null,
): asserts story is Story {
  if (story === null) {
    throw new AppError(ErrorCode.NOT_FOUND);
  }
  if (story.status !== 'pending') {
    throw new AppError(ErrorCode.STORY_ALREADY_REVIEWED, {
      details: { status: story.status },
    });
  }
}
