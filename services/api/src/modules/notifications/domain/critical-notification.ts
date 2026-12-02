import type { NotificationKind } from './notification-kind.type';
export function criticalNotification(kind: NotificationKind): boolean {
  return (
    kind === 'confirmed' ||
    kind === 'out_for_delivery' ||
    kind === 'delivery_failed'
  );
}
