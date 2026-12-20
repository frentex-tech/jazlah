import type { StoryLink } from '../domain/story-link.type';

/** A vendor's or Jazlah's new story. */
export type CreateOfferStoryInput = Readonly<{
  userId: string;
  mediaId: string;
  caption: string | null;
  link: StoryLink | null;
}>;
