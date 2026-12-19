import type { Story } from './story.type';

/** A story to save, as it starts: pending, or approved and published at once. */
export type NewStory = Readonly<
  Pick<
    Story,
    | 'authorType'
    | 'userId'
    | 'orderId'
    | 'orderNumber'
    | 'vendorId'
    | 'mediaId'
    | 'mediaKind'
    | 'mediaDurationMs'
    | 'authorName'
    | 'caption'
    | 'link'
    | 'reviewedBy'
    | 'reviewedAt'
  > &
    StoryPublication
>;

/** Whether a story shows yet, and until when. */
export type StoryPublication = Readonly<
  Pick<Story, 'publishedAt' | 'expiresAt'> & {
    status: Extract<Story['status'], 'pending' | 'approved'>;
  }
>;
