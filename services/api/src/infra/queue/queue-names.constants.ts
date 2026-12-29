/**
 * Every queue name in the API, in one place. The module that owns the work adds its
 * name here (`kebab-case`, no `:`), registers the queue with
 * `QueueRegistrationModule.register({ name: QUEUE_NAMES.<key> })` and keeps the
 * processor (`.claude/rules/modules.md`, "Jobs").
 */
export const QUEUE_NAMES = {
  /** Removes uploads not confirmed in time (media module). */
  mediaCleanup: 'media-cleanup',
  /** Gives back the wallet part of unpaid orders past their payment window (orders module). */
  walletHoldRelease: 'wallet-hold-release',
  /** Sends card refunds still waiting for the payment provider (refunds module). */
  cardRefunds: 'card-refunds',
  /** Retries pending late-capture refunds of order and charity payments (orders module). */
  lateRefunds: 'late-refunds',
  /** Re-checks recently cancelled order payment attempts with the provider (orders module). */
  cancelledPaymentRecheck: 'cancelled-payment-recheck',
  notifications: 'notifications',
  notificationRetention: 'notification-retention',
  notificationMaintenance: 'notification-maintenance',
  loyaltyMaintenance: 'loyalty-maintenance',
  /** Records order sales and refunds in the stores' ledger (finance module). */
  financeMaintenance: 'finance-maintenance',
  /** Ends Sahm Al-Khair share holds whose payment did not finish (charity module). */
  charityMaintenance: 'charity-maintenance',
  /** Expires occasion quotes past `quoteExpiresAt` with no order (occasions module). */
  occasionQuoteExpiry: 'occasion-quote-expiry',
  /** Sends the occasion balance-due notices and marks unpaid balances overdue (occasions module). */
  occasionBalanceDue: 'occasion-balance-due',
  /** Sends the 3-day and 1-day occasion event reminders (occasions module). */
  occasionReminders: 'occasion-reminders',
  /** Follows occasion orders: cancels or fulfils their requests, gives cancelled orders' carcasses back (occasions module). */
  occasionOrderEvents: 'occasion-order-events',
  /** Expires feed listings and buy requests past `expiresAt` (feed module). */
  feedExpiry: 'feed-expiry',
  /** Sends the feed listing expiring-soon push (feed module). */
  feedExpiringSoon: 'feed-expiring-soon',
  /** Starts due marketing campaigns and sends their batches (notifications module). */
  campaigns: 'campaigns',
  /** Asks for a rating 2 hours after an order is received (ratings module). */
  ratingRequests: 'rating-requests',
  /** Expires unpaid reserved-animal deposits, sends their due-soon notices and their provider refunds (visits module). */
  visitsAnimalDepositExpiry: 'visits-animal-deposit-expiry',
  /** Follows reserved animals' schedule orders: back to `deposit_paid` on a cancel before slaughter, `slaughtered` after (visits module). */
  visitsAnimalOrderEvents: 'visits-animal-order-events',
  /** Pushes a new chat message to a recipient with no open socket (chat module). */
  chatPush: 'chat-push',
  /** Expires visit bookings whose fee was not paid in time (visits module). */
  visitPaymentExpiry: 'visit-payment-expiry',
  /** Sends the 24 h and 2 h visit reminders (visits module). */
  visitReminders: 'visit-reminders',
  /** Completes checked-in visits and marks missed ones no-show (visits module). */
  visitCompletion: 'visit-completion',
  /** Sends visit fee card refunds waiting for the provider (visits module). */
  visitRefunds: 'visit-refunds',
  /** Relays vendor application messages from the outbox and sends their emails and SMS (vendors module). */
  vendorApplicationMessages: 'vendor-application-messages',
} as const satisfies Readonly<Record<string, string>>;
