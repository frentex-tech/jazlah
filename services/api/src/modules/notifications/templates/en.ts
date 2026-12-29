import type { NotificationKind } from '../domain/notification-kind.type';
import type { NotificationCopy } from '../domain/notification-copy.type';
import type { NotificationVariant } from '../domain/notification-variant.type';
export const EN_TEMPLATES = {
  confirmed: {
    title: 'Order confirmed',
    body: 'Your order is confirmed for your selected date.',
  },
  preparing: {
    title: 'Preparing your order',
    body: 'Preparation has started. We will let you know when it is ready.',
  },
  ready: { title: 'Order ready', body: 'Your order is ready.' },
  picked_up: {
    title: 'Courier collected your order',
    body: 'The courier has collected your order from the store.',
  },
  collected: {
    title: 'Order collected',
    body: 'Your order has been collected. Enjoy!',
  },
  out_for_delivery: {
    title: 'Order on the way',
    body: 'Your courier is on the way. Please keep your phone nearby.',
  },
  delivered: {
    title: 'Order delivered',
    body: 'Your order has been delivered. Enjoy!',
  },
  delivery_failed: {
    title: 'Delivery unsuccessful',
    body: 'We could not deliver your order. Please contact us for help.',
  },
  returned: {
    title: 'Order returned',
    body: 'Your order has returned to the store. Contact us if you need help.',
  },
  cancelled: {
    title: 'Order cancelled',
    body: 'Your order was cancelled. See the app for details.',
  },
  payment_expired: {
    title: 'Payment time expired',
    body: 'Your order was cancelled because the payment time expired. You can place a new order.',
  },
  refund_completed: {
    title: 'Refund issued',
    body: 'Your order payment was refunded. Your payment provider determines when it appears.',
  },
  charity_executed: {
    title: 'Your Sahm Al-Khair share is done',
    body: 'The sacrifice you shared in was carried out. Open it to see the proof.',
  },
  complaint_resolved: {
    title: 'Your complaint was answered',
    body: 'We reviewed and resolved your complaint. See our reply in the app.',
  },
  complaint_rejected: {
    title: 'Your complaint was answered',
    body: 'We reviewed your complaint. See our reply in the app.',
  },
  rating_request: {
    title: 'How was your order?',
    body: 'Rate your order and the store. Your opinion helps others choose.',
  },
  courier_assigned: {
    title: 'Courier assigned',
    body: 'Courier {courierName} is assigned to your order.',
  },
  delivery_rescheduled: {
    title: 'Delivery date changed',
    body: 'Your order’s delivery date changed to {date}.',
  },
  occasion_quoted: {
    title: 'Your quote is ready',
    body: 'Your quote for {number} is ready. Review it before {expiresAt}.',
  },
  occasion_rejected: {
    title: 'Occasion request declined',
    body: 'We couldn’t take occasion request {number}: {reason}',
  },
  occasion_expired: {
    title: 'Quote expired',
    body: 'The quote for {number} expired. You can ask for a new one.',
  },
  occasion_balance_due: {
    title: 'Balance due',
    body: 'The balance for {number} is due before {dueAt}.',
  },
  occasion_balance_overdue: {
    title: 'Balance not received',
    body: 'We haven’t received the balance for {number}. Pay it so we can prepare your order.',
  },
  occasion_reminder_d3: {
    title: 'Your occasion is coming up',
    body: '3 days to your occasion. Order {number} is on schedule.',
  },
  occasion_reminder_d1: {
    title: 'Your occasion is tomorrow',
    body: 'Your occasion is tomorrow. We arrive between {windowStart} and {windowEnd}.',
  },
  feed_listing_expiring: {
    title: 'Your listing ends soon',
    body: '"{title}" ends {expiresAt}. Renew it to keep it live',
  },
  feed_listing_expired: {
    title: 'Your listing ended',
    body: '"{title}" is no longer live. Renew it from My listings',
  },
  feed_buy_request_responded: {
    title: 'New reply to your request',
    body: 'A seller replied to "{titleEn}". Open the chat',
  },
  feed_seller_approved: {
    title: "You're a seller now",
    body: 'Your seller application is approved. You can post listings now',
  },
  feed_seller_rejected: {
    title: 'Seller application',
    body: "We couldn't approve your seller application. Open it to see why",
  },
  feed_listing_removed: {
    title: 'Post removed',
    body: 'Your post "{title}" was removed. Open it to see why',
  },
  feed_listing_restored: {
    title: 'Post restored',
    body: 'Your post "{title}" is visible again',
  },
  feed_warning: {
    title: 'Warning',
    body: 'We received a report about your activity in the feed marketplace. Please follow the terms of use',
  },
  feed_banned: {
    title: 'Suspended',
    body: "You've been suspended from the feed marketplace: {reason}",
  },
  feed_unbanned: {
    title: 'Suspension lifted',
    body: 'Your suspension was lifted. You can use the feed marketplace again',
  },
  animal_registered: {
    title: 'Animal registered',
    body: '{vendor} registered your animal ({tag}). Pay the deposit within {hours} to keep it.',
  },
  animal_deposit_due_soon: {
    title: 'Deposit due soon',
    body: '{hours} left to pay the deposit for animal {tag}. Pay it to keep the reservation.',
  },
  animal_deposit_paid: {
    title: 'Deposit received',
    body: 'We got the deposit for animal {tag}. You can now schedule the slaughter.',
  },
  animal_deposit_expired: {
    title: 'Deposit time ran out',
    body: "The deposit for animal {tag} wasn't paid in time, so the reservation was cancelled.",
  },
  animal_cancelled_by_vendor: {
    title: 'Animal reservation cancelled',
    body: '{vendor} cancelled animal {tag}.',
  },
  animal_cancelled_by_customer: {
    title: 'Customer cancelled',
    body: 'The customer cancelled animal {tag}.',
  },
  visit_booked: {
    title: 'Your visit is booked',
    body: 'Your visit to {vendorName} on {date} at {time}',
  },
  visit_reminder_24h: {
    title: 'Visit reminder',
    body: 'Your visit to {vendorName} is on {date} at {time}',
  },
  visit_reminder_2h: {
    title: 'Your visit is in 2 hours',
    body: 'Your visit to {vendorName} is at {time}. Directions are in the booking.',
  },
  visit_cancelled_by_vendor: {
    title: 'The vendor cancelled your visit',
    body: '{vendorName} cancelled your visit on {date}.{refundNote}',
  },
} as const satisfies Record<NotificationKind, NotificationCopy>;

/** The other copy of a kind, picked by the event's `variant` (animals.md §7). */
export const EN_VARIANTS: Readonly<
  Partial<
    Record<
      NotificationKind,
      Partial<Record<NotificationVariant, NotificationCopy>>
    >
  >
> = {
  animal_registered: {
    no_deposit: {
      title: 'Animal registered',
      body: '{vendor} registered your animal ({tag}). You can now schedule the slaughter.',
    },
  },
  animal_cancelled_by_vendor: {
    refund: {
      title: 'Animal reservation cancelled',
      body: '{vendor} cancelled animal {tag}. Your deposit will be refunded in full.',
    },
  },
};
