import type { ConversationContextPreview } from '@common/conversation-context/conversation-context.port';

/** The card of a context feed can't find any more (deleted, or no feed module): chat.md §3.1. */
export const REMOVED_CONTEXT_PREVIEW: ConversationContextPreview = {
  title: null,
  typeName: null,
  quantity: null,
  imageUrl: null,
  status: 'removed',
  available: false,
  priceHalalasPerUnit: null,
  unit: null,
  unitWeightKg: null,
};
