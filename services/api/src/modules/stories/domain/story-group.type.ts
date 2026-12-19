import type { StoryAuthorType } from './story-author-type.type';
import type { Story } from './story.type';

/** One author's live stories, oldest first. */
export type StoryGroup = Readonly<{
  /** `vendor:<store id>`, `platform`, or `customer:<user id>` (never shown as such). */
  key: string;
  authorType: StoryAuthorType;
  stories: readonly Story[];
}>;
