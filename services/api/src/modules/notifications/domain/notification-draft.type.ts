import type { NotificationKind } from './notification-kind.type';
import type { NotificationCopy } from './notification-copy.type';
import type { NotificationTarget } from './notification-target.type';
export type NotificationDraft = Readonly<{
  eventId: string;
  userId: string;
  target: NotificationTarget;
  kind: NotificationKind;
  ar: NotificationCopy;
  en: NotificationCopy;
  sms: boolean;
}>;
