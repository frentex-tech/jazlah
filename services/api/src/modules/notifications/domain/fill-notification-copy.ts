import type { NotificationCopy } from './notification-copy.type';

/**
 * The copy with each `{key}` replaced by the event's `params[key]` (a courier's name, a
 * delivery date); a key the event does not carry stays as written.
 */
export function fillNotificationCopy(
  copy: NotificationCopy,
  params: Readonly<Record<string, string>>,
): NotificationCopy {
  const fill = (text: string) =>
    text.replace(/\{(\w+)\}/g, (match, key: string) => params[key] ?? match);
  return { title: fill(copy.title), body: fill(copy.body) };
}
