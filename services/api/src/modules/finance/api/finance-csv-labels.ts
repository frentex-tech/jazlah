import type { CsvLanguage } from '@common/text/csv-language.type';
import type { LedgerEntryKind } from '../domain/ledger-entry-kind.type';
import type { PayoutStatus } from '../domain/payout-status.type';

/**
 * The finance CSVs' headers and values in each language (QA U-16): the dashboard's own
 * words for kinds and statuses. ASSUMPTION: the dashboard has no word for a `sale` entry;
 * «بيع» is ours.
 */
export const FINANCE_CSV_LABELS: Record<
  CsvLanguage,
  Readonly<{
    ledgerHeader: readonly string[];
    payoutsHeader: readonly string[];
    salesHeader: readonly string[];
    vatHeader: readonly string[];
    kind: Record<LedgerEntryKind, string>;
    payoutStatus: Record<PayoutStatus, string>;
    yes: string;
    no: string;
    total: string;
  }>
> = {
  ar: {
    ledgerHeader: [
      'الوقت',
      'النوع',
      'رقم الطلب',
      'المرجع',
      'المبيعات (ر.س)',
      'العمولة (ر.س)',
      'الصافي (ر.س)',
      'الرصيد بعدها (ر.س)',
      'مسوّاة',
    ],
    payoutsHeader: [
      'رقم التحويل',
      'المتجر',
      'معرّف المتجر',
      'بداية الفترة',
      'نهاية الفترة',
      'موعد التحويل',
      'المبلغ (ر.س)',
      'الحالة',
      'آخر 4 من الآيبان',
      'مرجع التحويل',
      'وقت التحويل',
      'حوّله',
    ],
    salesHeader: [
      'اليوم أو المتجر',
      'البائع',
      'الطلبات',
      'المبيعات (ر.س)',
      'العمولة (ر.س)',
    ],
    vatHeader: [
      'اليوم',
      'الطلبات',
      'رسوم الزيارات والعربون',
      'الإجمالي شامل الضريبة (ر.س)',
      'ضريبة القيمة المضافة (ر.س)',
      'منها الزيارات والعربون شامل الضريبة (ر.س)',
      'منها ضريبة الزيارات والعربون (ر.س)',
      'المسترد شامل الضريبة (ر.س)',
      'ضريبة المسترد (ر.س)',
      'صافي الضريبة (ر.س)',
    ],
    kind: {
      sale: 'بيع',
      refund: 'استرداد',
      payout: 'تحويل',
      adjustment: 'تسوية',
    },
    payoutStatus: {
      scheduled: 'بانتظار الاعتماد',
      paid: 'تم التحويل',
      on_hold: 'معلّقة',
    },
    yes: 'نعم',
    no: 'لا',
    total: 'الإجمالي',
  },
  en: {
    ledgerHeader: [
      'Time',
      'Kind',
      'Order number',
      'Reference',
      'Sales (SAR)',
      'Commission (SAR)',
      'Net (SAR)',
      'Balance after (SAR)',
      'Settled',
    ],
    payoutsHeader: [
      'Payout number',
      'Store',
      'Store ID',
      'Period start',
      'Period end',
      'Scheduled for',
      'Amount (SAR)',
      'Status',
      'IBAN last 4',
      'Transfer reference',
      'Paid at',
      'Paid by',
    ],
    salesHeader: [
      'Day or store',
      'Store',
      'Orders',
      'Sales (SAR)',
      'Commission (SAR)',
    ],
    vatHeader: [
      'Day',
      'Orders',
      'Visit fees & deposits',
      'Total incl. VAT (SAR)',
      'VAT (SAR)',
      'Of which visits & deposits incl. VAT (SAR)',
      'Of which visits & deposits VAT (SAR)',
      'Refunded incl. VAT (SAR)',
      'Refunds VAT (SAR)',
      'Net VAT (SAR)',
    ],
    kind: {
      sale: 'Sale',
      refund: 'Refund',
      payout: 'Payout',
      adjustment: 'Adjustment',
    },
    payoutStatus: {
      scheduled: 'Awaiting approval',
      paid: 'Paid',
      on_hold: 'On hold',
    },
    yes: 'Yes',
    no: 'No',
    total: 'Total',
  },
};
