import type { CsvLanguage } from '@common/text/csv-language.type';
import type { FulfilmentMethod } from '../domain/fulfilment-method.type';
import type { OrderPaymentMethod } from '../domain/order-payment-method.type';
import type { OrderStatus } from '../domain/order-status.type';
import type { OrderType } from '../domain/order-type.type';

/**
 * The orders CSV's header and values in each language (QA U-16): the dashboard's own words
 * for statuses and methods. ASSUMPTION: the dashboard names no `cooked`, `occasion`, `adha`
 * or `mixed` order type yet; these Arabic words are ours.
 */
export const ORDERS_CSV_LABELS: Record<
  CsvLanguage,
  Readonly<{
    header: readonly string[];
    status: Record<OrderStatus, string>;
    orderType: Record<OrderType, string>;
    fulfilment: Record<FulfilmentMethod, string>;
    paymentMethod: Record<OrderPaymentMethod, string>;
  }>
> = {
  ar: {
    header: [
      'رقم الطلب',
      'وقت الطلب',
      'الحالة',
      'المتجر',
      'العميل',
      'جوال العميل',
      'نوع الطلب',
      'طريقة الاستلام',
      'تاريخ الاستلام',
      'طريقة الدفع',
      'عدد المنتجات',
      'المجموع الفرعي (ر.س)',
      'رسوم التوصيل (ر.س)',
      'خصم الكوبون (ر.س)',
      'خصم النقاط (ر.س)',
      'الإجمالي (ر.س)',
      'ضريبة القيمة المضافة (ر.س)',
      'المدفوع من المحفظة (ر.س)',
      'المدفوع بالبطاقة أو نقدًا (ر.س)',
      'المسترد (ر.س)',
    ],
    status: {
      pending_payment: 'بانتظار الدفع',
      new: 'بانتظار التأكيد',
      confirmed: 'جديد',
      preparing: 'قيد التجهيز',
      ready: 'جاهز',
      picked_up: 'مع المندوب',
      out_for_delivery: 'في الطريق',
      delivered: 'تم التسليم',
      collected: 'تم الاستلام',
      cancelled: 'ملغي',
      delivery_failed: 'تعذّر التسليم',
      returned: 'مرتجع',
    },
    orderType: {
      ready_meat: 'لحوم جاهزة',
      carcass: 'ذبيحة',
      cooked: 'مطبوخ',
      occasion: 'مناسبات',
      adha: 'أضاحي',
      mixed: 'مختلط',
    },
    fulfilment: { delivery: 'توصيل', pickup: 'استلام من المتجر' },
    paymentMethod: {
      mada: 'بطاقة مدى',
      card: 'بطاقة ائتمان',
      applepay: 'Apple Pay',
      cod: 'عند الاستلام',
      wallet: 'المحفظة',
    },
  },
  en: {
    header: [
      'Order number',
      'Placed at',
      'Status',
      'Store',
      'Customer',
      'Customer phone',
      'Order type',
      'Fulfilment',
      'Fulfilment date',
      'Payment method',
      'Items',
      'Subtotal (SAR)',
      'Delivery fee (SAR)',
      'Coupon discount (SAR)',
      'Points discount (SAR)',
      'Total (SAR)',
      'VAT (SAR)',
      'Paid from wallet (SAR)',
      'Paid by card or cash (SAR)',
      'Refunded (SAR)',
    ],
    status: {
      pending_payment: 'Awaiting payment',
      new: 'Awaiting confirmation',
      confirmed: 'New',
      preparing: 'Preparing',
      ready: 'Ready',
      picked_up: 'With courier',
      out_for_delivery: 'Out for delivery',
      delivered: 'Delivered',
      collected: 'Collected',
      cancelled: 'Cancelled',
      delivery_failed: 'Delivery failed',
      returned: 'Returned',
    },
    orderType: {
      ready_meat: 'Ready meat',
      carcass: 'Carcass',
      cooked: 'Cooked',
      occasion: 'Occasion',
      adha: 'Adha',
      mixed: 'Mixed',
    },
    fulfilment: { delivery: 'Delivery', pickup: 'Store pickup' },
    paymentMethod: {
      mada: 'mada card',
      card: 'Credit card',
      applepay: 'Apple Pay',
      cod: 'Cash on delivery',
      wallet: 'Wallet',
    },
  },
};
