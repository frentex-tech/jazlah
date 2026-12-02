import type { NotificationDraft } from '../notification-draft.type';
import type { NotificationDeliveryRepository } from '../ports/notification-delivery.repository.port';
import type { DeliveryAttempt } from '../delivery-attempt.type';
import type { DeliveryOutcome } from '../delivery-outcome.type';
export class InMemoryNotificationDeliveryRepository implements NotificationDeliveryRepository {
  readonly attempts = new Map<string, DeliveryAttempt>();
  readonly outcomes = new Map<string, DeliveryOutcome>();
  readonly removed: string[] = [];
  readonly events = new Set<string>();
  save(draft: NotificationDraft): Promise<void> {
    this.events.add(draft.eventId);
    return Promise.resolve();
  }
  due(): Promise<readonly string[]> {
    return Promise.resolve([...this.attempts.keys()]);
  }
  claim(id: string): Promise<DeliveryAttempt | null> {
    if (
      this.outcomes.get(id)?.status === 'sent' ||
      this.outcomes.get(id)?.status === 'failed'
    )
      return Promise.resolve(null);
    return Promise.resolve(this.attempts.get(id) ?? null);
  }
  finish(attempt: DeliveryAttempt, outcome: DeliveryOutcome): Promise<void> {
    this.outcomes.set(attempt.id, outcome);
    return Promise.resolve();
  }
  removeInvalidDestination(attempt: DeliveryAttempt): Promise<void> {
    this.removed.push(attempt.deviceId);
    return Promise.resolve();
  }
  purge(): Promise<void> {
    return Promise.resolve();
  }
}
