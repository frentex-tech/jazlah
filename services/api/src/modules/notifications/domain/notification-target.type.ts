import type { CampaignLink } from './campaign-link.type';
import type { NOTIFICATION_ROUTES } from './notification-routes.constants';
/**
 * The `{ route, id }` the inbox and the push payload carry; `id` is never empty. A campaign's
 * may add a deep `link`; a `feed_buy_request` one a `conversationId` (#998).
 */
export type NotificationTarget = Readonly<{
  route: (typeof NOTIFICATION_ROUTES)[number];
  id: string;
  link?: CampaignLink;
  conversationId?: string;
}>;
