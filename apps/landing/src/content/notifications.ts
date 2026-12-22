import { formatNumber } from "@jazlah/ui/format";
import type { Locale } from "@/site";

export const notificationsCopy = {
  ar: {
    title: "الإشعارات",
    bellWord: "الإشعارات",
    unreadWord: (n: number) =>
      n === 1 ? "إشعار واحد غير مقروء" : `${formatNumber(n)} إشعارات غير مقروءة`,
    unreadDotLabel: "غير مقروء",
    markAllRead: "تحديد الكل كمقروء",
    markingAll: "جاري التحديث...",
    loadMore: "تحميل المزيد",
    empty: {
      title: "لا توجد إشعارات بعد",
      description: "ستظهر هنا تحديثات طلباتك والتنبيهات المهمة.",
      cta: "تصفح المنتجات",
    },
    error: {
      title: "تعذّر تحميل الإشعارات",
      description: "حدث خطأ مؤقت أثناء جلب الإشعارات.",
      retry: "إعادة المحاولة",
    },
    justNow: "الآن",
    minutesAgo: (n: number) => `منذ ${formatNumber(n)} د`,
    hoursAgo: (n: number) => `منذ ${formatNumber(n)} س`,
    daysAgo: (n: number) => `منذ ${formatNumber(n)} ي`,
  },
  en: {
    title: "Notifications",
    bellWord: "Notifications",
    unreadWord: (n: number) =>
      n === 1 ? "1 unread notification" : `${formatNumber(n)} unread notifications`,
    unreadDotLabel: "Unread",
    markAllRead: "Mark all as read",
    markingAll: "Updating...",
    loadMore: "Load more",
    empty: {
      title: "No notifications yet",
      description: "Order updates and important alerts will appear here.",
      cta: "Browse products",
    },
    error: {
      title: "Could not load notifications",
      description: "A temporary error occurred while fetching notifications.",
      retry: "Try again",
    },
    justNow: "Just now",
    minutesAgo: (n: number) => `${formatNumber(n)}m ago`,
    hoursAgo: (n: number) => `${formatNumber(n)}h ago`,
    daysAgo: (n: number) => `${formatNumber(n)}d ago`,
  },
} satisfies Record<Locale, unknown>;
