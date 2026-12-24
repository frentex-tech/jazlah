import { deliveryRetryAt } from '../domain/delivery-retry-at';
import { criticalNotification } from '../domain/critical-notification';
import { NOTIFICATION_KINDS } from '../domain/notification-kinds.constants';
import { AR_TEMPLATES } from './ar';
import { EN_TEMPLATES } from './en';
it('bounds jittered backoff and provides both languages for every event', () => {
  const at = new Date('2026-12-02T00:00:00Z');
  expect(deliveryRetryAt(at, 1, 0).getTime() - at.getTime()).toBe(60_000);
  expect(deliveryRetryAt(at, 2, 1).getTime() - at.getTime()).toBe(240_000);
  for (const kind of NOTIFICATION_KINDS) {
    expect(AR_TEMPLATES[kind].body).toBeTruthy();
    expect(EN_TEMPLATES[kind].body).toBeTruthy();
  }
  expect(NOTIFICATION_KINDS.filter(criticalNotification)).toEqual([
    'confirmed',
    'out_for_delivery',
    'delivery_failed',
    // Contract v11-part3/occasions.md §10: SMS for these three occasion kinds.
    'occasion_balance_due',
    'occasion_balance_overdue',
    'occasion_reminder_d1',
  ]);
  expect(NOTIFICATION_KINDS).not.toContain('pending_payment');
  expect(EN_TEMPLATES.payment_expired.body).toContain('payment time expired');
});
