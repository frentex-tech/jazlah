import type { NotificationKind } from './notification-kind.type';
export function criticalNotification(kind: NotificationKind): boolean {
  return (
    kind === 'confirmed' ||
    kind === 'out_for_delivery' ||
    kind === 'delivery_failed' ||
    kind === 'occasion_balance_due' ||
    kind === 'occasion_balance_overdue' ||
    kind === 'occasion_reminder_d1'
  );
}
