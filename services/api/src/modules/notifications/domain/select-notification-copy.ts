import type { NotificationCopy } from './notification-copy.type';
/** English only when explicitly preferred; Arabic is the default/fallback. */
export function selectNotificationCopy(
  locale: string | undefined,
  ar: NotificationCopy,
  en: NotificationCopy,
): NotificationCopy {
  return locale === 'en' ? en : ar;
}
