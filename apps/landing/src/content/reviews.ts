import type { Locale } from '@/site';

export const reviewsCopy = {
  ar: {
    heading: 'تقييمات العملاء',
    summaryLabel: (avg: string, count: string) => `متوسط التقييم ${avg} من 5 بناءً على ${count} تقييم`,
    reviewStarsLabel: (stars: string) => `${stars} من 5 نجوم`,
    countLabel: (count: string) => `${count} تقييم`,
    loadMore: 'عرض المزيد من التقييمات',
    loadingMore: 'جارٍ التحميل...',
    retry: 'إعادة المحاولة',
    error: {
      title: 'تعذّر تحميل التقييمات',
      description: 'تأكد من اتصالك بالإنترنت وحاول مرة ثانية.',
      rateLimited: (seconds: string) => `طلبات كثيرة في وقت قصير. حاول مرة ثانية بعد ${seconds} ثانية.`,
    },
  },
  en: {
    heading: 'Customer reviews',
    summaryLabel: (avg: string, count: string) => `Average rating ${avg} out of 5 from ${count} reviews`,
    reviewStarsLabel: (stars: string) => `${stars} out of 5 stars`,
    countLabel: (count: string) => `${count} reviews`,
    loadMore: 'Load more reviews',
    loadingMore: 'Loading...',
    retry: 'Try again',
    error: {
      title: 'Could not load reviews',
      description: 'Check your internet connection and try again.',
      rateLimited: (seconds: string) => `Too many requests. Please try again in ${seconds} seconds.`,
    },
  },
} satisfies Record<Locale, unknown>;
