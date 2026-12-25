import { formatNumber } from '@jazlah/ui/format';
import type { Locale } from '@/site';

function servesAr(n: number): string {
  const num = formatNumber(n);
  if (n === 1) return 'يكفي شخصاً واحداً';
  if (n === 2) return 'يكفي شخصين';
  if (n >= 3 && n <= 10) return `يكفي ${num} أشخاص`;
  return `يكفي ${num} شخصاً`;
}

function servesEn(n: number): string {
  const num = formatNumber(n);
  return n === 1 ? 'Serves 1 person' : `Serves ${num} people`;
}

export const cookingCopy = {
  ar: {
    title: 'أطباق مطبوخة',
    description: 'أطباق لحم مطبوخة وجاهزة للتوصيل من مطابخ جزلة الشريكة.',
    eyebrow: 'مطابخ جزلة',
    subtitle: 'اختر طبقك المطبوخ الجاهز للتوصيل، محضّر من ذبائح جزلة الطازجة.',
    allDishes: 'الكل',
    dishesFilterLabel: 'تصفية حسب الطبق',
    serves: servesAr,
    earliestDelivery: (day: string) => `أقرب توصيل: ${day}`,
    cookForMe: {
      heading: 'اطبخها لي',
      optional: 'اختياري',
      hint: 'يمكنك طلب طبخ الذبيحة في أحد مطابخ جزلة الشريكة وتوصيلها جاهزة.',
      none: 'بدون طبخ',
      noneDetail: 'توصيل أو استلام لحم طازج بدون طبخ',
      deliveryOnlyNote: 'الطلبات المطبوخة متاحة للتوصيل فقط.',
    },
    lineLabel: 'الطبخ',
    isolation: {
      title: 'تحتاج الأطباق المطبوخة سلة منفصلة',
      fallbackMessage: 'الأطباق المطبوخة لازم تكون في سلة لحالها، فرّغ السلة عشان تكمل',
      confirm: 'تفريغ السلة والمتابعة',
      cancel: 'إلغاء',
    },
    order: {
      heading: 'مراحل الطبخ والتوصيل',
      kitchen: 'المطبخ',
      stages: {
        preparing: 'تجهيز اللحم',
        at_kitchen: 'في المطبخ',
        cooking: 'جاري الطبخ',
        ready: 'جاهز للتوصيل',
        on_the_way: 'في الطريق',
        cancelled: 'ملغي',
      },
    },
    empty: {
      title: 'لا توجد أطباق مطبوخة متاحة حالياً',
      body: 'جرّب اختيار طبق آخر أو تصفح كل المنتجات.',
      allProducts: 'كل المنتجات',
      clearFilter: 'عرض كل الأطباق',
    },
    error: {
      title: 'تعذّر تحميل الأطباق المطبوخة',
      description: 'حدث خطأ أثناء تحميل القائمة. حاول مرة أخرى.',
      rateLimited: (seconds: string) => `طلبات كثيرة. حاول مجدداً بعد ${seconds} ثانية.`,
      retry: 'إعادة المحاولة',
    },
    loadMore: 'عرض المزيد',
    loading: 'جاري تحميل الأطباق المطبوخة',
  },
  en: {
    title: 'Cooked dishes',
    description: 'Freshly cooked meat dishes ready for delivery from Jazla partner kitchens.',
    eyebrow: 'Jazla Kitchens',
    subtitle: 'Choose a cooked dish prepared from fresh Jazla meat and delivered ready to serve.',
    allDishes: 'All',
    dishesFilterLabel: 'Filter by dish',
    serves: servesEn,
    earliestDelivery: (day: string) => `Earliest delivery: ${day}`,
    cookForMe: {
      heading: 'Cook it for me',
      optional: 'Optional',
      hint: 'Have your order cooked at a Jazla partner kitchen and delivered ready to serve.',
      none: 'Without cooking',
      noneDetail: 'Fresh raw meat for delivery or pickup',
      deliveryOnlyNote: 'Cooked orders are available for delivery only.',
    },
    lineLabel: 'Cooking',
    isolation: {
      title: 'Cooked dishes need their own cart',
      fallbackMessage: 'Cooked dishes need their own cart. Empty your cart to continue.',
      confirm: 'Empty cart and continue',
      cancel: 'Cancel',
    },
    order: {
      heading: 'Cooking and delivery progress',
      kitchen: 'Kitchen',
      stages: {
        preparing: 'Preparing meat',
        at_kitchen: 'At the kitchen',
        cooking: 'Cooking',
        ready: 'Ready for delivery',
        on_the_way: 'On the way',
        cancelled: 'Cancelled',
      },
    },
    empty: {
      title: 'No cooked dishes available right now',
      body: 'Try another dish filter or browse all products.',
      allProducts: 'All products',
      clearFilter: 'Show all dishes',
    },
    error: {
      title: 'Could not load cooked dishes',
      description: 'Something went wrong while loading the list. Please try again.',
      rateLimited: (seconds: string) => `Too many requests. Please try again in ${seconds} seconds.`,
      retry: 'Try again',
    },
    loadMore: 'Load more',
    loading: 'Loading cooked dishes',
  },
} satisfies Record<Locale, unknown>;
