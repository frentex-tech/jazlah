import type { ConversationContextPreview } from '@common/conversation-context/conversation-context.port';
import { buyRequestStatusAt } from '../domain/feed-buy-request.state-machine';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';

/** A request's chat card (feed.md §4.6): no title or image (the client builds the line), the budget as the price. */
export function toFeedBuyRequestPreview(
  request: FeedBuyRequest,
  now: Date,
): ConversationContextPreview {
  const status = buyRequestStatusAt(request, now);
  return {
    title: null,
    typeName: request.type.name,
    quantity: request.quantity,
    imageUrl: null,
    status,
    available: status === 'open',
    priceHalalasPerUnit: request.budgetHalalasPerUnit,
    unit: request.unit,
    unitWeightKg: request.unitWeightKg,
  };
}
