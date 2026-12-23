/**
 * The fixed labels of a breakdown (contract §5.1 and §5.2). A line's label is
 * `<quantity> × <product name>`; a cook row's is `<quantity> × <cook prefix> <dish name>`.
 * ASSUMPTION: the contract shows no cook label; this wording waits for the owner's review.
 */
export const OCCASION_BREAKDOWN_LABELS = {
  services: {
    ar: 'الذبح والتقطيع والتغليف',
    en: 'Slaughter, cutting and packing',
  },
  delivery: { ar: 'التوصيل', en: 'Delivery' },
  vat: { ar: 'شامل ضريبة القيمة المضافة 15%', en: 'Includes 15% VAT' },
  cookPrefix: { ar: 'طبخ', en: 'Cooking' },
} as const;
