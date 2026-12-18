import type { NOTIFICATION_ROUTES } from './notification-routes.constants';
/** The `{ route, id }` the inbox and the push payload carry; `id` is never empty. */
export type NotificationTarget = Readonly<{
  route: (typeof NOTIFICATION_ROUTES)[number];
  id: string;
}>;
