import { formatNumber } from '@jazlah/ui/format';
import type { Locale } from '@/site';

function arCount(count: number): string {
  if (count === 1) return 'تقييم واحد';
  if (count === 2) return 'تقييمان';
  const rest = count % 100;
  if (rest >= 3 && rest <= 10) return `${formatNumber(count)} تقييمات`;
  return `${formatNumber(count)} ${rest >= 11 ? 'تقييمًا' : 'تقييم'}`;
}
const enCount = (count: number) => (count === 1 ? '1 review' : `${formatNumber(count)} reviews`);

export const reviewsCopy = {
  ar: {
    heading: 'تقييمات العملاء',
    summaryLabel: (avg: string, count: number) => `متوسط التقييم ${avg} من 5، عدد التقييمات ${formatNumber(count)}`,
    reviewStarsLabel: (stars: string) => `${stars} من 5 نجوم`,
    countLabel: arCount,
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
    summaryLabel: (avg: string, count: number) => `Average rating ${avg} out of 5 from ${enCount(count)}`,
    reviewStarsLabel: (stars: string) => `${stars} out of 5 stars`,
    countLabel: enCount,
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
