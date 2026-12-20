import type { STORY_LINK_KINDS } from './story-link-kinds.constants';

/** Where a story leads: a product or a store, by id. */
export type StoryLink = Readonly<{
  kind: (typeof STORY_LINK_KINDS)[number];
  id: string;
}>;
