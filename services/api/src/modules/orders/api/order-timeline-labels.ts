import type { Language } from '@common/i18n/language.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { OrderTimelineEntry } from '../domain/order-timeline-entry.type';
import type { OrderPaymentMethod } from '../domain/order-payment-method.type';
import type { OrderStatus } from '../domain/order-status.type';
import { ORDERS_CSV_LABELS } from './orders-csv-labels';

const WORDS = {
  ar: {
    destination: { wallet: 'المحفظة', original: 'البطاقة' },
    state: { pending: 'قيد التنفيذ', succeeded: 'تم', failed: 'فشل' },
    paid: {
      deposit: 'دفع العربون',
      balance: 'دفع المتبقي',
      full: 'دفع كامل المبلغ',
    },
    refund: {
      deposit: 'استرداد العربون إلى',
      balance: 'استرداد المتبقي إلى',
      full: 'استرداد المبلغ إلى',
    },
  },
  en: {
    destination: { wallet: 'the wallet', original: 'the card' },
    state: { pending: 'pending', succeeded: 'succeeded', failed: 'failed' },
    paid: {
      deposit: 'Deposit paid',
      balance: 'Balance paid',
      full: 'Paid in full',
    },
    refund: {
      deposit: 'Deposit refund to',
      balance: 'Balance refund to',
      full: 'Full amount refund to',
    },
  },
} as const;

/** A stored `yyyy-MM-dd` as the dashboard reads it: «الأحد 27 ديسمبر 2026», "Sunday, 27 December 2026". */
function longDate(date: string, language: Language): string {
  if (!RiyadhCalendar.isCalendarDate(date)) {
    return date;
  }
  const ar = language === 'ar';
  const parts = new Intl.DateTimeFormat(
    ar ? 'ar-u-ca-gregory-nu-latn' : 'en-GB',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    },
  ).formatToParts(Date.parse(`${date}T00:00:00Z`));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value;
  // Built from parts so ICU's separators (Arabic «،») never leak in.
  return `${part('weekday')}${ar ? '' : ','} ${part('day')} ${part('month')} ${part('year')}`;
}

/** `plain` without a detail, else `lead` and the detail (a kitchen or a driver's name). */
function withDetail(
  plain: string,
  lead: string,
  detail: string | null,
): string {
  return detail === null ? plain : `${lead} ${detail}`;
}

/**
 * The admin timeline's label of an entry in `language` (ADM-DSH-2): statuses and methods
 * in the dashboard's own words (`ORDERS_CSV_LABELS`). A payment line or card refund of an
 * occasion payment names its part (deposit, balance, full; contract §6.5).
 */
export function orderTimelineLabel(
  entry: Pick<
    OrderTimelineEntry,
    'kind' | 'detail' | 'detailEn' | 'state' | 'occasionPart'
  >,
  language: Language,
): string {
  const csv = ORDERS_CSV_LABELS[language];
  const words = WORDS[language];
  const ar = language === 'ar';
  const shown = ar ? entry.detail : (entry.detailEn ?? entry.detail);
  const detail = shown ?? '';
  switch (entry.kind) {
    case 'status_changed':
      return `${ar ? 'الحالة' : 'Status'}: ${csv.status[detail as OrderStatus]}`;
    case 'payment_captured':
      return `${entry.occasionPart === undefined ? (ar ? 'تم الدفع' : 'Paid') : words.paid[entry.occasionPart]} (${csv.paymentMethod[detail as OrderPaymentMethod]})`;
    case 'payment_failed':
      return `${ar ? 'فشل الدفع' : 'Payment failed'} (${csv.paymentMethod[detail as OrderPaymentMethod]})`;
    case 'wallet_paid':
      return ar ? 'دفع من المحفظة' : 'Paid from the wallet';
    case 'wallet_restored':
      return ar ? 'إرجاع إلى المحفظة' : 'Given back to the wallet';
    case 'refund_created': {
      const to = words.destination[detail as keyof typeof words.destination];
      const state = words.state[entry.state as keyof typeof words.state];
      const refund =
        entry.occasionPart === undefined
          ? ar
            ? 'استرداد إلى'
            : 'Refund to'
          : words.refund[entry.occasionPart];
      return `${refund} ${to} (${state})`;
    }
    case 'courier_assigned':
      return shown === null
        ? ar
          ? 'تعيين مندوب'
          : 'Courier assigned'
        : `${ar ? 'تعيين مندوب' : 'Courier assigned'}: ${detail}`;
    case 'delivery_rescheduled':
      return shown === null
        ? ar
          ? 'إعادة جدولة التوصيل'
          : 'Delivery rescheduled'
        : `${ar ? 'إعادة جدولة التوصيل إلى' : 'Delivery rescheduled to'} ${longDate(detail, language)}`;
    case 'complaint_opened':
      return ar ? `شكوى جديدة ${detail}` : `Complaint ${detail} opened`;
    case 'complaint_resolved':
      return ar ? `حُلّت الشكوى ${detail}` : `Complaint ${detail} resolved`;
    case 'complaint_rejected':
      return ar ? `رُفضت الشكوى ${detail}` : `Complaint ${detail} rejected`;
    case 'cooking_assigned':
      return withDetail(
        ar ? 'إسناد الطبخ لمطبخ' : 'Cooking assigned to a kitchen',
        ar ? 'إسناد الطبخ إلى' : 'Cooking assigned to',
        shown,
      );
    case 'cooking_meat_sent':
      return withDetail(
        ar ? 'إرسال اللحم للمطبخ' : 'Meat sent to the kitchen',
        ar ? 'إرسال اللحم للمطبخ مع' : 'Meat sent to the kitchen with',
        shown,
      );
    case 'cooking_received':
      if (shown === null) {
        return ar ? 'استلم المطبخ اللحم' : 'The kitchen received the meat';
      }
      if (!ar) {
        return `Meat received by ${detail}`;
      }
      // A name that already says «مطبخ» would read «مطبخ مطبخ …».
      return detail.includes('مطبخ')
        ? `${detail} استلم اللحم`
        : `استلم مطبخ ${detail} اللحم`;
    case 'cooking_started':
      return withDetail(
        ar ? 'بدأ الطبخ' : 'Cooking started',
        ar ? 'بدأ الطبخ في' : 'Cooking started at',
        shown,
      );
    case 'cooking_rescheduled':
      return shown === null
        ? ar
          ? 'إعادة جدولة الطبخ'
          : 'Cooking rescheduled'
        : `${ar ? 'إعادة جدولة الطبخ إلى' : 'Cooking rescheduled to'} ${longDate(detail, language)}`;
    case 'cooking_ready':
      return withDetail(
        ar ? 'الطبخ جاهز' : 'Cooking ready',
        ar ? 'الطبخ جاهز في' : 'Cooking ready at',
        shown,
      );
  }
}
