'use client';

// «طلبات الشراء»: Figma has no frame for it; built from the listings pattern (manager decision, moderation.md §5.3).
import { nameOf } from '@/features/orders/format';
import { PostsList, type PostsConfig } from './listings-list';
import { REQUEST_STATUSES, type RequestRow } from './types';

const REQUESTS: PostsConfig<RequestRow> = {
  section: 'requests',
  api: '/api/admin/feed/buy-requests',
  href: '/admin/feed/buy-requests',
  tabs: [
    { key: 'reported', query: { reported: 'true' }, count: (n) => n.reported!, statuses: REQUEST_STATUSES },
    { key: 'open', query: { status: 'open' }, count: (n) => n.open!, statuses: ['open'] },
    { key: 'closed', query: { status: 'closed,expired' }, count: (n) => n.closed! + n.expired!, statuses: ['closed', 'expired'] },
    { key: 'removed', query: { status: 'removed' }, count: (n) => n.removed!, statuses: ['removed'] },
  ],
  ownerOf: (r) => r.owner,
  amount: (r, locale) => `${r.quantity} ${nameOf(r.unit, locale)}`,
};

export function RequestsList() {
  return <PostsList config={REQUESTS} />;
}
