import type { NotificationKind } from './notification-kind.type';
import type { NotificationCopy } from './notification-copy.type';
export type NotificationDraft = Readonly<{
  eventId: string;
  userId: string;
  orderId: string;
  kind: NotificationKind;
  ar: NotificationCopy;
  en: NotificationCopy;
  sms: boolean;
}>;
