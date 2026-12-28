export type PushMessage = Readonly<{
  notificationId: string;
  destinations: readonly string[];
  title: string;
  body: string;
  /** Pushes with the same key stack as one thread: Android `tag`, iOS `thread-id` (chat: `chat:{conversationId}`). */
  threadKey?: string;
  data?: Readonly<{
    route:
      | 'order'
      | 'charity'
      | 'campaign'
      | 'occasion'
      | 'chat'
      | 'feed_listing'
      | 'feed_buy_request'
      | 'feed_seller'
      | 'feed'
      | 'animal'
      | 'visit';
    id: string;
    /** A campaign's deep link; sent as the string keys `linkKind` and `linkId`. */
    link?: Readonly<{ kind: 'product' | 'category'; id: string }>;
    /** A feed buy request's conversation to open; sent as the string key `conversationId`. */
    conversationId?: string;
  }>;
}>;
export type PushResult = Readonly<
  { destination: string } & (
    | { accepted: true; messageId: string }
    | {
        accepted: false;
        reason: 'misconfigured' | 'invalid-destination';
        retryable: false;
      }
    | {
        accepted: false;
        reason: 'unavailable' | 'throttled';
        retryable: boolean;
        /** Earliest retry requested by the provider, in epoch milliseconds. */
        retryAfterAt?: number;
      }
  )
>;
