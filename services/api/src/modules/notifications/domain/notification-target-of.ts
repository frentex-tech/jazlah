import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CampaignLink } from './campaign-link.type';
import type { NotificationTarget } from './notification-target.type';
/**
 * The target of a stored notification. The `notifications_one_target_check` constraint keeps exactly
 * one of the target ids set, so the throw only fires if that constraint is ever dropped. `link` is
 * the campaign's deep link, if any.
 */
export function notificationTargetOf(
  ids: Readonly<{
    orderId: string | null;
    charitySacrificeId: string | null;
    campaignId: string | null;
    occasionRequestId: string | null;
    feedListingId: string | null;
    feedBuyRequestId: string | null;
    feedSellerApplicationId: string | null;
    feedUserId: string | null;
    reservedAnimalId?: string | null;
    conversationId?: string | null;
    visitBookingId?: string | null;
  }>,
  link: CampaignLink | null = null,
): NotificationTarget {
  if (ids.orderId !== null) return { route: 'order', id: ids.orderId };
  if (ids.charitySacrificeId !== null)
    return { route: 'charity', id: ids.charitySacrificeId };
  if (ids.occasionRequestId !== null)
    return { route: 'occasion', id: ids.occasionRequestId };
  if (ids.feedListingId !== null)
    return { route: 'feed_listing', id: ids.feedListingId };
  if (ids.feedBuyRequestId !== null)
    return {
      route: 'feed_buy_request',
      id: ids.feedBuyRequestId,
      ...(ids.conversationId == null
        ? {}
        : { conversationId: ids.conversationId }),
    };
  if (ids.feedSellerApplicationId !== null)
    return { route: 'feed_seller', id: ids.feedSellerApplicationId };
  if (ids.feedUserId !== null) return { route: 'feed', id: ids.feedUserId };
  if (ids.reservedAnimalId != null)
    return { route: 'animal', id: ids.reservedAnimalId };
  if (ids.visitBookingId != null)
    return { route: 'visit', id: ids.visitBookingId };
  if (ids.campaignId !== null)
    return {
      route: 'campaign',
      id: ids.campaignId,
      ...(link === null ? {} : { link }),
    };
  throw new AppError(ErrorCode.INTERNAL_ERROR);
}
