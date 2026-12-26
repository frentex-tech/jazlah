import type { FeedSellerApplication } from './feed-seller-application.type';

/** A seller application with who decided it (null until decided, or once that account is gone). */
export type FeedSellerApplicationRecord = FeedSellerApplication &
  Readonly<{ decidedBy: string | null }>;
