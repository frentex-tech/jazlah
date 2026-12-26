import type { FeedSellerApplication } from '../domain/feed-seller-application.type';

/** What applying answers: the application, and whether this call created it (201) or found it pending (200). */
export interface FeedSellerApplicationResult {
  application: FeedSellerApplication;
  created: boolean;
}
