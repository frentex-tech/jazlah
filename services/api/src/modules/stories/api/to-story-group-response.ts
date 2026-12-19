import { createHash } from 'node:crypto';
import type { StoryGroupView } from '../application/story-group-view.type';
import type { StoryGroupResponseDto } from './dto/story-group-response.dto';
import { toPublicStoryResponse } from './to-public-story-response';

/** A customer's group key that never reveals who they are, yet stays the same between reads. */
function publicKey(key: string): string {
  return key.startsWith('customer:')
    ? `customer:${createHash('sha256').update(key).digest('hex').slice(0, 16)}`
    : key;
}

/** One circle of the stories bar. */
export function toStoryGroupResponse(
  group: StoryGroupView,
): StoryGroupResponseDto {
  const newest = group.stories.at(-1);
  return {
    key: publicKey(group.key),
    authorType: group.authorType,
    authorName: newest?.story.authorName ?? '',
    vendor: newest?.vendor ?? null,
    stories: group.stories.map(toPublicStoryResponse),
  };
}
