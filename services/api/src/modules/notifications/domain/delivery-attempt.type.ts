import type { NotificationTarget } from './notification-target.type';
export type DeliveryAttempt = Readonly<{
  id: string;
  userId: string;
  deviceId: string;
  leaseUntil: Date;
  attempts: number;
  channel: string;
  destination: string;
  title: string;
  body: string;
  target: NotificationTarget;
  notificationId: string;
}>;
