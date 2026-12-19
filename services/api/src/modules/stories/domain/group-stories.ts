import type { StoryGroup } from './story-group.type';
import type { Story } from './story.type';

function keyOf(story: Story): string {
  if (story.authorType === 'platform') return 'platform';
  return story.authorType === 'vendor'
    ? `vendor:${story.vendorId}`
    : `customer:${story.userId}`;
}

/**
 * The stories bar: live stories by author, each author's oldest first; Jazlah first, then
 * the authors by their newest story, newest first.
 */
export function groupStories(stories: readonly Story[]): StoryGroup[] {
  const groups = new Map<string, Story[]>();
  for (const story of stories) {
    const key = keyOf(story);
    groups.set(key, [...(groups.get(key) ?? []), story]);
  }
  const newest = (items: readonly Story[]) =>
    Math.max(...items.map((story) => story.createdAt.getTime()));
  return [...groups.entries()]
    .map(([key, items]) => ({
      key,
      authorType: items[0].authorType,
      stories: [...items].sort(
        (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
      ),
    }))
    .sort((a, b) =>
      a.key === 'platform'
        ? -1
        : b.key === 'platform'
          ? 1
          : newest(b.stories) - newest(a.stories),
    );
}
