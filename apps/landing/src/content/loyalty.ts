import type { components } from "@jazlah/api-client";
import type { Locale } from "@/site";

export type LoyaltyTier = components["schemas"]["LoyaltyTier"];
export type PointsTxType = components["schemas"]["PointsTransactionType"];
export type BonusActionKind =
  components["schemas"]["PointsBonusActionResponseDto"]["action"];

type LoyaltyDictionary = {
  metaTitle: string;
  title: string;
  balanceLabel: string;
  pointsCount: (points: string) => string;
  valueLabel: string;
  expiringLabel: string;
  expiringNone: string;
  expiringNotice: (points: string, date: string) => string;
  tierTitle: string;
  tierCurrent: (tier: string) => string;
  tierProgressLabel: string;
  tierProgressText: (earned: string, threshold: string, nextTier: string) => string;
  tierPointsToNext: (points: string, nextTier: string) => string;
  tierTopReached: (earned: string) => string;
  rulesTitle: string;
  earnRate: (pointsPerRiyal: string) => string;
  redeemRate: (valuePerPoint: string, minPoints: string, maxPercent: string) => string;
  waysToEarnTitle: string;
  bonusPoints: (points: string) => string;
  historyTitle: string;
  orderNumber: (number: string) => string;
  balanceAfter: (points: string) => string;
  loadMore: string;
  loadingMore: string;
  retry: string;
  empty: {
    title: string;
    description: string;
    cta: string;
  };
  error: {
    title: string;
    description: string;
    rateLimited: (seconds: string) => string;
  };
  tiers: Record<LoyaltyTier, string>;
  bonusActions: Record<BonusActionKind, string>;
  txTypes: Record<PointsTxType, string>;
};

export const loyaltyCopy: Record<Locale, LoyaltyDictionary> = {
  ar: {
    metaTitle: "نقاط الولاء | جزلة",
    title: "نقاط الولاء",
    balanceLabel: "رصيد النقاط",
    pointsCount: (points: string) => `${points} نقطة`,
    valueLabel: "القيمة عند الدفع",
    expiringLabel: "نقاط قريبة الانتهاء",
    expiringNone: "لا توجد نقاط قريبة الانتهاء",
    expiringNotice: (points: string, date: string) =>
      `${points} نقطة تنتهي في ${date}`,
    tierTitle: "مستوى العضوية",
    tierCurrent: (tier: string) => `المستوى الحالي: ${tier}`,
    tierProgressLabel: "التقدم نحو المستوى التالي",
    tierProgressText: (earned: string, threshold: string, nextTier: string) =>
      `${earned} / ${threshold} نقطة خلال آخر 12 شهرًا للوصول إلى ${nextTier}`,
    tierPointsToNext: (points: string, nextTier: string) =>
      `يتبقّى ${points} نقطة للوصول إلى مستوى ${nextTier}.`,
    tierTopReached: (earned: string) =>
      `وصلت إلى أعلى مستوى عضوية (${earned} نقطة خلال آخر 12 شهرًا).`,
    rulesTitle: "كيف تكسب وتستبدل النقاط",
    earnRate: (pointsPerRiyal: string) =>
      `تكسب ${pointsPerRiyal} نقطة عن كل ريال على قيمة المنتجات بعد اكتمال الطلب.`,
    redeemRate: (valuePerPoint: string, minPoints: string, maxPercent: string) =>
      `كل نقطة تساوي ${valuePerPoint}، والحد الأدنى للاستبدال ${minPoints} نقطة بحد أقصى ${maxPercent}% من قيمة المنتجات.`,
    waysToEarnTitle: "طرق كسب نقاط إضافية",
    bonusPoints: (points: string) => `+${points} نقطة`,
    historyTitle: "سجل النقاط",
    orderNumber: (number: string) => `طلب رقم ${number}`,
    balanceAfter: (points: string) => `الرصيد بعد الحركة: ${points} نقطة`,
    loadMore: "عرض المزيد",
    loadingMore: "جارٍ التحميل…",
    retry: "إعادة المحاولة",
    empty: {
      title: "لا توجد حركات نقاط بعد",
      description:
        "اطلب من جزلة أو شارك تجربتك لتبدأ بجمع النقاط واستبدالها في طلباتك القادمة.",
      cta: "تصفح المنتجات",
    },
    error: {
      title: "تعذّر تحميل نقاط الولاء",
      description: "حدث خطأ أثناء تحميل بيانات النقاط. حاول مرة أخرى.",
      rateLimited: (seconds: string) => `حاول مجددًا بعد ${seconds} ثانية.`,
    },
    tiers: {
      silver: "فضي",
      gold: "ذهبي",
      platinum: "بلاتيني",
    },
    bonusActions: {
      story_published: "نشر قصة استلام طلب",
      rating: "تقييم طلب مكتمل",
      referral: "دعوة صديق للطلب من جزلة",
      charity_contribution: "المساهمة في سهم الخير",
    },
    txTypes: {
      earn: "نقاط مكتسبة من طلب",
      bonus: "نقاط مكافأة",
      redeem: "استبدال نقاط في طلب",
      expire: "انتهاء صلاحية نقاط",
      reversal: "استرجاع نقاط",
      admin_credit: "إضافة نقاط من الإدارة",
      admin_debit: "خصم نقاط من الإدارة",
    },
  },
  en: {
    metaTitle: "Loyalty points | Jazla",
    title: "Loyalty points",
    balanceLabel: "Points balance",
    pointsCount: (points: string) => `${points} pts`,
    valueLabel: "Value at checkout",
    expiringLabel: "Expiring soon",
    expiringNone: "No points expiring soon",
    expiringNotice: (points: string, date: string) =>
      `${points} pts expire on ${date}`,
    tierTitle: "Membership tier",
    tierCurrent: (tier: string) => `Current tier: ${tier}`,
    tierProgressLabel: "Progress to next tier",
    tierProgressText: (earned: string, threshold: string, nextTier: string) =>
      `${earned} / ${threshold} points in the last 12 months towards ${nextTier}`,
    tierPointsToNext: (points: string, nextTier: string) =>
      `${points} more points to reach ${nextTier}.`,
    tierTopReached: (earned: string) =>
      `You have reached the highest tier (${earned} points in the last 12 months).`,
    rulesTitle: "How earning and redemption work",
    earnRate: (pointsPerRiyal: string) =>
      `Earn ${pointsPerRiyal} point(s) per SAR spent on items once your order is completed.`,
    redeemRate: (valuePerPoint: string, minPoints: string, maxPercent: string) =>
      `Each point is worth ${valuePerPoint}. Minimum redemption is ${minPoints} points, up to ${maxPercent}% of items.`,
    waysToEarnTitle: "Ways to earn bonus points",
    bonusPoints: (points: string) => `+${points} pts`,
    historyTitle: "Points history",
    orderNumber: (number: string) => `Order ${number}`,
    balanceAfter: (points: string) => `Balance after: ${points} pts`,
    loadMore: "Load more",
    loadingMore: "Loading…",
    retry: "Try again",
    empty: {
      title: "No points activity yet",
      description:
        "Complete orders or earn bonus rewards to collect points and redeem them at checkout.",
      cta: "Browse products",
    },
    error: {
      title: "Could not load your loyalty points",
      description:
        "Something went wrong while loading your points. Please try again.",
      rateLimited: (seconds: string) => `Try again in ${seconds} seconds.`,
    },
    tiers: {
      silver: "Silver",
      gold: "Gold",
      platinum: "Platinum",
    },
    bonusActions: {
      story_published: "Publish an order story",
      rating: "Rate a completed order",
      referral: "Refer a friend to Jazla",
      charity_contribution: "Contribute to Sahm Al-Khair",
    },
    txTypes: {
      earn: "Order points earned",
      bonus: "Bonus points",
      redeem: "Points redeemed",
      expire: "Points expired",
      reversal: "Points reversal",
      admin_credit: "Admin credit",
      admin_debit: "Admin debit",
    },
  },
};
