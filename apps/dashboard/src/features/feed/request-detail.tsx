'use client';

// «طلب شراء»: Figma has no frame for it; built from the listing detail (manager decision, moderation.md §5.3).
import { nameOf } from '@/features/orders/format';
import { PostDetail, type PostDetailConfig } from './listing-detail';
import type { BuyRequest } from './types';

const REQUEST: PostDetailConfig<BuyRequest> = {
  section: 'requests',
  kind: 'request',
  api: '/api/admin/feed/buy-requests',
  ownerOf: (r) => r.owner,
  facts: (r, locale) => [['quantity', `${r.quantity} ${nameOf(r.unit, locale)}`]],
};

export function RequestDetail({ id }: { id: string }) {
  return <PostDetail id={id} config={REQUEST} />;
}
