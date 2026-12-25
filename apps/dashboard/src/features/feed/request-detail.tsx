'use client';

import { dateOf } from '@/features/orders/format';
import { PostDetail, type PostDetailConfig } from './listing-detail';
import { unitPrice } from './listings-list';
import { Phone } from './sellers-list';
import { type BuyRequest, requestTitle } from './types';

// «طلب شراء»: Figma has no frame for it; built from the listing detail (manager decision, moderation.md §5.3).
const REQUEST: PostDetailConfig<BuyRequest> = {
  section: 'requests',
  kind: 'request',
  api: '/api/admin/feed/buy-requests',
  ownerOf: (r) => r.owner,
  titleOf: (r, t, locale) => requestTitle(t, r, locale),
  facts: (r, t, locale) => [
    ['quantity', t(`units.${r.unit}`, { count: r.quantity })],
    ['unitWeight', r.unitWeightKg && t('units.unitWeight', { unit: t(`units.name.${r.unit}`), kg: r.unitWeightKg })],
    ['budget', r.budgetHalalasPerUnit != null && unitPrice(r.budgetHalalasPerUnit, r.unit, t, locale)],
    ['neededBy', r.neededBy && dateOf(r.neededBy, locale)],
    ['responses', t('requests.detail.responsesCount', { count: r.responsesCount })],
  ],
  ownerFacts: (r) => [['phone', <Phone key="phone" value={r.owner.phone} />]],
  textOf: (r) => ({ key: 'notes', value: r.notes }),
};

export function RequestDetail({ id }: { id: string }) {
  return <PostDetail id={id} config={REQUEST} />;
}
