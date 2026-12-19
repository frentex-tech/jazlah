import type { CampaignContent } from '../domain/campaign-content.type';
/** A draft's content for the use case tests. */
export const CAMPAIGN_TEST_CONTENT: CampaignContent = {
  titleAr: 'عرض',
  titleEn: 'Offer',
  bodyAr: 'خصم',
  bodyEn: 'Discount',
  segment: { kind: 'all' },
  link: { kind: 'product', id: 'product-1' },
};
