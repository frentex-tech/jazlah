import type { StoryVendor } from './story-vendor.type';
import type { Story } from './story.type';

/** A story with what the apps show beside it: its file's URL and its store. */
export type StoryView = Readonly<{
  story: Story;
  /** Null only if the file is no longer ready. */
  mediaUrl: string | null;
  /** Null only for a store that no longer exists. */
  vendor: StoryVendor | null;
}>;
