/** What feed moderation writes to the audit log (`action`, with its `entity`), contract §7. Cascades write none. */
export const MODERATION_AUDIT = {
  sellerApplicationApproved: {
    action: 'feed.seller_application.approved',
    entity: 'feed_seller_application',
  },
  sellerApplicationRejected: {
    action: 'feed.seller_application.rejected',
    entity: 'feed_seller_application',
  },
  listingRemoved: { action: 'feed.listing.removed', entity: 'feed_listing' },
  listingRestored: { action: 'feed.listing.restored', entity: 'feed_listing' },
  buyRequestRemoved: {
    action: 'feed.buy_request.removed',
    entity: 'feed_buy_request',
  },
  buyRequestRestored: {
    action: 'feed.buy_request.restored',
    entity: 'feed_buy_request',
  },
  reportWarned: { action: 'feed.report.warned', entity: 'feed_report' },
  reportClosed: { action: 'feed.report.closed', entity: 'feed_report' },
  reportDismissed: { action: 'feed.report.dismissed', entity: 'feed_report' },
  userBanned: { action: 'feed.user.banned', entity: 'user' },
  userUnbanned: { action: 'feed.user.unbanned', entity: 'user' },
  transcriptViewed: {
    action: 'feed.conversation.transcript_viewed',
    entity: 'conversation',
  },
} as const;
