import { formatNumber } from '@jazlah/ui/format';
import type { Locale } from '@/site';

export function countCarcassesAr(n: number): string {
  const num = formatNumber(n);
  if (n === 1) return 'ذبيحة واحدة';
  if (n === 2) return 'ذبيحتان';
  if (n >= 3 && n <= 10) return `${num} ذبائح`;
  return `${num} ذبيحة`;
}

export function countCarcassesEn(n: number): string {
  const num = formatNumber(n);
  return n === 1 ? '1 carcass' : `${num} carcasses`;
}

export const adhaCopy = {
  ar: {
    title: 'موسم الأضاحي',
    description: 'احجز أضحيتك مبكراً واختر اليوم والفترة المناسبة في عيد الأضحى.',
    eyebrow: 'عيد الأضحى المبارك',
    hijriYear: (year: number) => `موسم أضاحي ${formatNumber(year)} هـ`,
    phases: {
      early: 'الحجز المبكر متاح',
      direct: 'الحجز متاح',
      closed: 'الحجز مغلق',
      opensAt: (date: string) => `يبدأ الحجز ${date}`,
      ended: 'انتهى الحجز',
    },
    dates: {
      eidDay: 'يوم العيد',
      bookingOpens: 'بداية الحجز',
      earlyEnds: 'نهاية الحجز المبكر',
      lastBooking: 'آخر موعد للحجز',
    },
    cancelRule: (hours: number) =>
      `يمكنك إلغاء طلب الأضحية حتى ${formatNumber(hours)} ساعة قبل موعد الفترة المختارة.`,
    daysHeading: 'أيام وفترات الحجز',
    productsHeading: 'الأضاحي المتاحة',
    slotsHeading: 'اختر اليوم والفترة',
    remaining: (n: number) => `متبقي ${countCarcassesAr(n)}`,
    full: 'مكتمل',
    notEnoughRoom: (needed: number) => `السعة المتبقية لا تكفي لـ ${countCarcassesAr(needed)}`,
    noCookingOnDay: 'الطبخ غير متاح في هذا اليوم',
    cutUnavailableHeading: 'تقطيعات غير متاحة في هذا اليوم',
    isolation: {
      title: 'الأضحية تحتاج سلة منفصلة',
      fallbackMessage: 'الأضحية لازم تكون في سلة لحالها، فرّغ السلة عشان تكمل',
      confirm: 'تفريغ السلة والمتابعة',
      cancel: 'إلغاء',
    },
    payment: {
      noCodNote: 'الدفع عند الاستلام غير متاح لطلبات الأضاحي؛ يتم السداد إلكترونياً أو عبر المحفظة.',
    },
    dayReasons: {
      FULL: 'مكتمل في هذا اليوم',
      PAST_CUTOFF: 'انتهى وقت الحجز لهذا اليوم',
      CUT_NOT_ALLOWED: 'التقطيع المختار غير متاح في هذا اليوم',
      COOKING_NOT_ALLOWED: 'الطبخ غير متاح في هذا اليوم',
      NOT_SEASON_DAY: 'هذا اليوم ليس ضمن أيام الموسم',
    },
    errors: {
      ADHA_SLOT_REQUIRED: 'اختر إحدى الفترات المتاحة للأضحية.',
      DAY_NOT_AVAILABLE: 'هذا اليوم غير متاح للحجز الآن. اختر يوماً آخر.',
      DAY_FULL: 'اكتملت الفترة المختارة. اختر فترة أو يوماً آخر.',
      ADHA_CUT_NOT_ALLOWED: 'التقطيع المختار غير متاح في هذا اليوم. اختر يوماً آخر أو عدّل التقطيع من السلة.',
      ADHA_COOKING_NOT_ALLOWED: 'الطبخ غير متاح في هذا اليوم. اختر يوماً آخر أو أزل خيار الطبخ من السلة.',
    },
    order: {
      slotLabel: 'فترة الأضحية',
      cancelUntil: (formatted: string) => `يمكنك الإلغاء حتى ${formatted}`,
      cancelWindowClosed: 'انتهت مدة إلغاء الأضحية، تواصل مع خدمة العملاء للمساعدة.',
    },
    noSeason: {
      title: 'لا يوجد موسم أضاحي نشط حالياً',
      body: 'سيتم فتح حجز الأضاحي عند بدء الموسم القادم. يمكنك تصفح منتجاتنا المتاحة الآن.',
      browseProducts: 'تصفح المنتجات',
    },
    emptyProducts: {
      title: 'لا توجد أضاحي متاحة حالياً',
      body: 'تحقق لاحقاً أو تصفح بقية المنتجات.',
    },
    error: {
      title: 'تعذّر تحميل بيانات موسم الأضاحي',
      description: 'حدث خطأ أثناء التحميل. حاول مرة أخرى.',
      rateLimited: (seconds: string) => `طلبات كثيرة. حاول مجدداً بعد ${seconds} ثانية.`,
      retry: 'إعادة المحاولة',
    },
    loadMore: 'عرض المزيد',
    loading: 'جاري تحميل موسم الأضاحي',
  },
  en: {
    title: 'Eid al-Adha Season',
    description: 'Book your Eid al-Adha sacrifice early and choose your preferred day and time slot.',
    eyebrow: 'Eid al-Adha',
    hijriYear: (year: number) => `Adha Season ${formatNumber(year)} AH`,
    phases: {
      early: 'Early booking open',
      direct: 'Booking open',
      closed: 'Booking closed',
      opensAt: (date: string) => `Booking opens ${date}`,
      ended: 'Booking ended',
    },
    dates: {
      eidDay: 'Eid day',
      bookingOpens: 'Booking opens',
      earlyEnds: 'Early booking ends',
      lastBooking: 'Last booking date',
    },
    cancelRule: (hours: number) =>
      `You can cancel your Adha order up to ${formatNumber(hours)} hours before your chosen slot.`,
    daysHeading: 'Season days and slots',
    productsHeading: 'Available sacrifices',
    slotsHeading: 'Choose day and time slot',
    remaining: (n: number) => `${countCarcassesEn(n)} remaining`,
    full: 'Full',
    notEnoughRoom: (needed: number) => `Not enough room for ${countCarcassesEn(needed)}`,
    noCookingOnDay: 'Cooking is not available on this day',
    cutUnavailableHeading: 'Cuts not available on this day',
    isolation: {
      title: 'Adha orders need their own cart',
      fallbackMessage: 'An Adha order needs its own cart. Empty your cart to continue.',
      confirm: 'Empty cart and continue',
      cancel: 'Cancel',
    },
    payment: {
      noCodNote: 'Cash on delivery is not available for Adha orders; please pay online or with your wallet.',
    },
    dayReasons: {
      FULL: 'Fully booked on this day',
      PAST_CUTOFF: 'Booking cut-off passed for this day',
      CUT_NOT_ALLOWED: 'Selected cut is not available on this day',
      COOKING_NOT_ALLOWED: 'Cooking is not available on this day',
      NOT_SEASON_DAY: 'This day is not part of the season',
    },
    errors: {
      ADHA_SLOT_REQUIRED: 'Please choose an available Adha time slot.',
      DAY_NOT_AVAILABLE: 'This day is not available. Please choose another day.',
      DAY_FULL: 'This slot is full. Please choose another slot or day.',
      ADHA_CUT_NOT_ALLOWED: 'This cut is not available on this day. Choose another day or update your cart.',
      ADHA_COOKING_NOT_ALLOWED: 'Cooking is not available on this day. Choose another day or remove cooking in your cart.',
    },
    order: {
      slotLabel: 'Adha slot',
      cancelUntil: (formatted: string) => `You can cancel until ${formatted}`,
      cancelWindowClosed: 'The time to cancel this Adha order has passed. Please contact customer service.',
    },
    noSeason: {
      title: 'No active Adha season right now',
      body: 'Adha bookings will open when the next season starts. You can browse our available products now.',
      browseProducts: 'Browse products',
    },
    emptyProducts: {
      title: 'No Adha products available right now',
      body: 'Check back soon or browse all products.',
    },
    error: {
      title: 'Could not load Eid al-Adha season',
      description: 'Something went wrong while loading. Please try again.',
      rateLimited: (seconds: string) => `Too many requests. Please try again in ${seconds} seconds.`,
      retry: 'Try again',
    },
    loadMore: 'Load more',
    loading: 'Loading Eid al-Adha season',
  },
} satisfies Record<Locale, unknown>;
