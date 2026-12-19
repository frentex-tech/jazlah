import type { StoryFeature } from '../domain/ports/story-feature.port';
import type { StoryAuthorType } from '../domain/story-author-type.type';

/** Whose stories the public feed shows: customers' always, vendors' and Jazlah's while `vendorStories` is on. */
export async function liveAuthorTypes(
  feature: StoryFeature,
): Promise<readonly StoryAuthorType[]> {
  return (await feature.offerStoriesEnabled())
    ? ['customer', 'vendor', 'platform']
    : ['customer'];
}
