import type { StoryAuthorType } from '../domain/story-author-type.type';
import type { StoryView } from '../domain/story-view.type';

/** One author's live stories with their links, oldest first. */
export type StoryGroupView = Readonly<{
  key: string;
  authorType: StoryAuthorType;
  stories: readonly StoryView[];
}>;
