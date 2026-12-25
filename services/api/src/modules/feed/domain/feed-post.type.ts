import type { FeedPostType } from './feed-post-type.type';

/**
 * A listing or buy request as moderation reads it (#150). `title` is a listing's title or
 * a buy request's Arabic card title «مطلوب {quantity} {unit} {type}» (feed.md §3.5);
 * `titleEn` is a listing's title again, or the request's English line. `status` is the
 * stored status (feed.md §2.2, §2.3), not the one as of now.
 */
export type FeedPost = Readonly<{
  type: FeedPostType;
  id: string;
  ownerId: string;
  title: string;
  titleEn: string;
  status: string;
}>;
