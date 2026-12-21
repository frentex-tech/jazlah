import type { Language } from '@common/i18n/language.type';
import type { OrderTimelineEntry } from '../domain/order-timeline-entry.type';
import type { OrderPaymentMethod } from '../domain/order-payment-method.type';
import type { OrderStatus } from '../domain/order-status.type';
import { ORDERS_CSV_LABELS } from './orders-csv-labels';

const WORDS = {
  ar: {
    destination: { wallet: 'المحفظة', original: 'البطاقة' },
    state: { pending: 'قيد التنفيذ', succeeded: 'تم', failed: 'فشل' },
  },
  en: {
    destination: { wallet: 'the wallet', original: 'the card' },
    state: { pending: 'pending', succeeded: 'succeeded', failed: 'failed' },
  },
} as const;

/**
 * The admin timeline's label of an entry in `language` (ADM-DSH-2): statuses and methods
 * in the dashboard's own words (`ORDERS_CSV_LABELS`).
 */
export function orderTimelineLabel(
  entry: Pick<OrderTimelineEntry, 'kind' | 'detail' | 'state'>,
  language: Language,
): string {
  const csv = ORDERS_CSV_LABELS[language];
  const words = WORDS[language];
  const ar = language === 'ar';
  const detail = entry.detail ?? '';
  switch (entry.kind) {
    case 'status_changed':
      return `${ar ? 'الحالة' : 'Status'}: ${csv.status[detail as OrderStatus]}`;
    case 'payment_captured':
      return `${ar ? 'تم الدفع' : 'Paid'} (${csv.paymentMethod[detail as OrderPaymentMethod]})`;
    case 'payment_failed':
      return `${ar ? 'فشل الدفع' : 'Payment failed'} (${csv.paymentMethod[detail as OrderPaymentMethod]})`;
    case 'wallet_paid':
      return ar ? 'دفع من المحفظة' : 'Paid from the wallet';
    case 'wallet_restored':
      return ar ? 'إرجاع إلى المحفظة' : 'Given back to the wallet';
    case 'refund_created': {
      const to = words.destination[detail as keyof typeof words.destination];
      const state = words.state[entry.state as keyof typeof words.state];
      return `${ar ? 'استرداد إلى' : 'Refund to'} ${to} (${state})`;
    }
    case 'courier_assigned':
      return entry.detail === null
        ? ar
          ? 'تعيين مندوب'
          : 'Courier assigned'
        : `${ar ? 'تعيين مندوب' : 'Courier assigned'}: ${detail}`;
    case 'delivery_rescheduled':
      return entry.detail === null
        ? ar
          ? 'إعادة جدولة التوصيل'
          : 'Delivery rescheduled'
        : `${ar ? 'إعادة جدولة التوصيل إلى' : 'Delivery rescheduled to'} ${detail}`;
    case 'complaint_opened':
      return ar ? `شكوى جديدة ${detail}` : `Complaint ${detail} opened`;
    case 'complaint_resolved':
      return ar ? `حُلّت الشكوى ${detail}` : `Complaint ${detail} resolved`;
    case 'complaint_rejected':
      return ar ? `رُفضت الشكوى ${detail}` : `Complaint ${detail} rejected`;
  }
}
