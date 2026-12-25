import type { FeedPostType } from './feed-post-type.type';

/**
 * A listing or buy request as moderation needs it. `title` is the report's snapshot and
 * the notices' `{title}`: a listing's title, or a buy request's Arabic card title «مطلوب
 * {quantity} {unit} {type}» (feed.md §3.5); `titleEn` is the same in English (a listing's
 * title again). `status` is feed's raw status (feed.md §2.2, §2.3).
 */
export type FeedPost = Readonly<{
  type: FeedPostType;
  id: string;
  ownerId: string;
  title: string;
  titleEn: string;
  status: string;
}>;
