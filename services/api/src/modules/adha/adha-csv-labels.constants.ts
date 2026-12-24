import type { CsvLanguage } from '@common/text/csv-language.type';

/**
 * The slaughter list's words in each language (contract §5.2): the header (the store
 * column is left out when one vendor is exported), the methods, the payment states, and
 * the cells for no cut and a pickup. ASSUMPTION: a size without a tag shows its
 * approximate weight in grams («جم» / "g"); the contract names only "size name".
 */
export const ADHA_CSV_LABELS: Record<
  CsvLanguage,
  Readonly<{
    header: Readonly<{
      number: string;
      store: string;
      rest: readonly string[];
    }>;
    method: Readonly<{ delivery: string; pickup: string }>;
    payment: Readonly<{
      paid: string;
      awaiting: string;
      partlyRefunded: string;
      refunded: string;
    }>;
    noCut: string;
    storePickup: string;
    grams: string;
  }>
> = {
  ar: {
    header: {
      number: 'رقم الطلب',
      store: 'المتجر',
      rest: [
        'العميل',
        'الجوال',
        'المنتج',
        'الحجم',
        'الكمية',
        'التقطيع',
        'الطريقة',
        'الفترة',
        'العنوان',
        'ملاحظات',
        'حالة الدفع',
      ],
    },
    method: { delivery: 'توصيل', pickup: 'استلام' },
    payment: {
      paid: 'مدفوع',
      awaiting: 'بانتظار الدفع',
      partlyRefunded: 'مسترد جزئيًا',
      refunded: 'مسترد',
    },
    noCut: 'بدون',
    storePickup: 'استلام من المتجر',
    grams: 'جم',
  },
  en: {
    header: {
      number: 'Order number',
      store: 'Store',
      rest: [
        'Customer',
        'Phone',
        'Product',
        'Size',
        'Quantity',
        'Cutting',
        'Method',
        'Slot',
        'Address',
        'Notes',
        'Payment status',
      ],
    },
    method: { delivery: 'Delivery', pickup: 'Pickup' },
    payment: {
      paid: 'Paid',
      awaiting: 'Awaiting payment',
      partlyRefunded: 'Partly refunded',
      refunded: 'Refunded',
    },
    noCut: 'None',
    storePickup: 'Store pickup',
    grams: 'g',
  },
};
