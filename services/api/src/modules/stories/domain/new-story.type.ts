import type { Story } from './story.type';

/** A story to save: always pending, posted for an order. */
export type NewStory = Readonly<
  Pick<
    Story,
    'userId' | 'vendorId' | 'mediaId' | 'mediaKind' | 'authorName' | 'caption'
  > & { orderId: string; orderNumber: string }
>;
