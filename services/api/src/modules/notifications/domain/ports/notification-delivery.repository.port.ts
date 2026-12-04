import type { NotificationDraft } from '../notification-draft.type';
import type { DeliveryAttempt } from '../delivery-attempt.type';
import type { DeliveryOutcome } from '../delivery-outcome.type';
export const NOTIFICATION_DELIVERIES = Symbol('NOTIFICATION_DELIVERIES');
export interface NotificationDeliveryRepository {
  save(draft: NotificationDraft): Promise<void>;
  due(): Promise<readonly string[]>;
  claim(id: string): Promise<DeliveryAttempt | null>;
  finish(attempt: DeliveryAttempt, outcome: DeliveryOutcome): Promise<void>;
  removeInvalidDestination(attempt: DeliveryAttempt): Promise<void>;
  purge(): Promise<void>;
}
