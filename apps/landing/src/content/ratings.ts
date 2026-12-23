import { formatNumber } from "@jazlah/ui/format";
import type { Locale } from "@/site";

export const ratingsCopy = {
  ar: {
    title: "تقييم الطلب",
    cta: "قيّم طلبك",
    ratedTitle: "تقييمك لهذا الطلب",
    ratedOn: (date: string) => `تم التقييم في ${date}`,
    orderStars: "تقييم الطلب والمنتجات",
    vendorStars: "تقييم المتجر",
    deliveryStars: "تقييم التوصيل (اختياري)",
    deliveryStarsDisplay: "التوصيل",
    required: "مطلوب",
    starLabel: (n: number) =>
      n === 1 ? "نجمة واحدة من 5" : `${formatNumber(n)} نجوم من 5`,
    ratingAriaLabel: (value: number) => `${formatNumber(value)} من 5 نجوم`,
    commentLabel: "تعليقك (اختياري)",
    commentPlaceholder: "شاركنا رأيك في جودة اللحوم والتغليف والخدمة...",
    commentCounter: (used: number, max: number) =>
      `${formatNumber(used)} / ${formatNumber(max)}`,
    noEditNote: "لا يمكن تعديل التقييم بعد إرساله.",
    loyaltyBonus: (points: number) =>
      `ستحصل على ${formatNumber(points)} نقطة ولاء عند إرسال تقييمك.`,
    submit: "إرسال التقييم",
    cancel: "إلغاء",
    success: "شكراً لك! تم حفظ تقييمك بنجاح.",
    validation: {
      orderStars: "اختر تقييمك للطلب والمنتجات.",
      vendorStars: "اختر تقييمك للمتجر.",
      commentTooLong: "يجب ألا يتجاوز التعليق 500 حرف.",
    },
    errors: {
      loadTitle: "تعذّر تحميل التقييم",
      loadBody: "حدث خطأ مؤقت أثناء جلب حالة التقييم.",
      retry: "إعادة المحاولة",
      alreadyExists: "لقد قيّمت هذا الطلب مسبقاً. جاري عرض تقييمك.",
      orderNotReceived:
        "يمكنك تقييم الطلب بعد استلامه فقط. جاري تحديث حالة الطلب.",
      featureDisabled: "خدمة التقييمات غير متاحة حالياً.",
      rateLimited: (seconds: string) =>
        `طلبات كثيرة جداً. حاول مرة أخرى بعد ${seconds} ثانية.`,
      generic: "تعذّر إرسال التقييم. حاول مرة أخرى.",
    },
  },
  en: {
    title: "Order rating",
    cta: "Rate your order",
    ratedTitle: "Your rating for this order",
    ratedOn: (date: string) => `Rated on ${date}`,
    orderStars: "Order & products",
    vendorStars: "Store",
    deliveryStars: "Delivery (optional)",
    deliveryStarsDisplay: "Delivery",
    required: "Required",
    starLabel: (n: number) =>
      n === 1 ? "1 star out of 5" : `${formatNumber(n)} stars out of 5`,
    ratingAriaLabel: (value: number) => `${formatNumber(value)} out of 5 stars`,
    commentLabel: "Comment (optional)",
    commentPlaceholder: "Share your thoughts on quality, packaging, and service...",
    commentCounter: (used: number, max: number) =>
      `${formatNumber(used)} / ${formatNumber(max)}`,
    noEditNote: "Ratings cannot be edited after submitting.",
    loyaltyBonus: (points: number) =>
      `You will earn ${formatNumber(points)} loyalty points when you submit your rating.`,
    submit: "Submit rating",
    cancel: "Cancel",
    success: "Thank you! Your rating has been saved.",
    validation: {
      orderStars: "Please rate the order and products.",
      vendorStars: "Please rate the store.",
      commentTooLong: "Comment must be 500 characters or fewer.",
    },
    errors: {
      loadTitle: "Could not load rating",
      loadBody: "A temporary error occurred while checking your rating.",
      retry: "Try again",
      alreadyExists: "You have already rated this order. Loading your rating.",
      orderNotReceived:
        "You can rate this order only after receiving it. Reloading order status.",
      featureDisabled: "Ratings are not available right now.",
      rateLimited: (seconds: string) =>
        `Too many requests. Please try again in ${seconds} seconds.`,
      generic: "Could not submit your rating. Please try again.",
    },
  },
} satisfies Record<Locale, unknown>;
