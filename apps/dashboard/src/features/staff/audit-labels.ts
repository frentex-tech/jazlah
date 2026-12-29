/**
 * The audit log's action keys and entity types the API writes (`*-audit-actions.constants.ts` in each module), each
 * labelled under `audit.actions` and `audit.entities` in the messages; audit-labels.test.ts fails on a new one. An
 * unknown action reads «إجراء آخر»; an unknown entity type shows as received.
 */
export const AUDIT_ACTIONS = [
  'adha.season.updated', 'adha.season.activated', 'adha.season.deactivated',
  'auth.account.deleted',
  'campaign.created', 'campaign.updated', 'campaign.scheduled', 'campaign.cancelled', 'campaign.deleted',
  'catalog.product.approved', 'catalog.product.rejected', 'catalog.product.published', 'catalog.product.updated', 'catalog.product.price_changed',
  'catalog.change_request.approved', 'catalog.change_request.rejected',
  'catalog.dish.created', 'catalog.dish.updated', 'catalog.product.cooking_updated',
  'charity.sacrifice.created', 'charity.sacrifice.executed', 'charity.settings.updated',
  'cms.banner.created', 'cms.banner.updated', 'cms.banner.deleted', 'cms.popup.created', 'cms.popup.updated', 'cms.popup.deleted', 'cms.page.updated',
  'complaints.complaint.assigned', 'complaints.complaint.prioritised', 'complaints.complaint.resolved', 'complaints.complaint.rejected',
  'coupons.coupon.created', 'coupons.coupon.updated',
  'coverage.zone.created', 'coverage.zone.updated', 'coverage.zone.deleted',
  'customers.customer.blocked', 'customers.customer.unblocked',
  'delivery.shipment.assigned', 'delivery.shipment.status-changed', 'delivery.order.rescheduled', 'delivery.cod-settlement.created', 'delivery.cod-settlement.settled',
  'feed.type.created', 'feed.type.updated', 'feed.settings.updated',
  'feed.seller_application.approved', 'feed.seller_application.rejected',
  'feed.listing.removed', 'feed.listing.restored', 'feed.buy_request.removed', 'feed.buy_request.restored',
  'feed.report.warned', 'feed.report.closed', 'feed.report.dismissed', 'feed.user.banned', 'feed.user.unbanned',
  'feed.conversation.transcript_viewed',
  'finance.payout.paid', 'finance.payout.capped', 'finance.settings.updated',
  'freshness.record.updated',
  'kitchens.kitchen.created', 'kitchens.kitchen.updated', 'kitchens.kitchen.paused', 'kitchens.kitchen.resumed',
  'kitchens.user.added', 'kitchens.user.deactivated', 'kitchens.user.reactivated',
  'kitchens.job.assigned', 'kitchens.job.reassigned', 'kitchens.job.meat_sent', 'kitchens.job.rescheduled',
  'loyalty.points.adjusted', 'loyalty.settings.updated', 'loyalty.tiers.updated',
  'occasions.request.quoted', 'occasions.request.rejected', 'occasions.settings.updated',
  'orders.status.transitioned', 'orders.order.courier-requested', 'orders.order.internal_note_changed',
  'payments.payment.late_captured', 'payments.animal_deposit_refund.failed',
  'ratings.rating.hidden', 'ratings.rating.unhidden',
  'refunds.refund.created', 'refunds.card_refund.refused', 'refunds.card_refund.failed', 'refunds.card_refund.to_wallet',
  'scheduling.vendor_capacity.updated', 'scheduling.day_capacity.updated', 'scheduling.day_capacity.cleared',
  'scheduling.vendor_schedule.updated', 'scheduling.vendor_schedule_day.updated',
  'seed.coverage-zone.seeded',
  'settings.operations.updated', 'settings.features.updated', 'settings.ordering.paused', 'settings.ordering.resumed',
  'staff.member.added', 'staff.member.changed', 'staff.role.added', 'staff.role.changed',
  'stories.story.approved', 'stories.story.rejected', 'stories.story.hidden', 'stories.story.posted', 'stories.settings.updated',
  'vendors.application.approved', 'vendors.application.rejected', 'vendors.vendor.created', 'vendors.vendor.profile_updated',
  'vendors.vendor.commission_changed', 'vendors.vendor.suspended', 'vendors.vendor.reinstated',
  'visits.settings.updated', 'visits.vendor.updated', 'visits.override.set', 'visits.override.deleted',
  'wallet.wallet.adjusted',
] as const;

export const AUDIT_ENTITIES = [
  'adha_season', 'campaign', 'charity_sacrifice', 'charity_settings', 'cms_banner', 'cms_page', 'cms_popup', 'cod-settlement', 'complaint', 'conversation', 'cooking_job', 'coupon', 'coverage_zone', 'customer',
  'dish', 'feed_buy_request', 'feed_listing', 'feed_report', 'feed_seller_application', 'feed_settings', 'feed_type', 'finance_settings', 'freshness-record', 'kitchen', 'kitchen_user', 'loyalty_settings', 'occasion_request', 'occasion_settings', 'operations_settings', 'order', 'outbox_event', 'payment', 'points_transaction',
  'product', 'product_change_request', 'rating', 'shipment', 'staff_member', 'staff_role', 'story', 'story_settings', 'user', 'vendor', 'vendor_application',
  'vendor_payout', 'visit_settings',
] as const;

type Translate = { has: (k: string) => boolean; (k: string): string };
/** An action the dashboard has no label for yet reads «إجراء آخر», not the raw key (QA U-5). */
export const actionLabel = (t: Translate, action: string) => (t.has(`actions.${action}`) ? t(`actions.${action}`) : t('otherAction'));
export const entityLabel = (t: Translate, type: string) => (t.has(`entities.${type}`) ? t(`entities.${type}`) : type);
