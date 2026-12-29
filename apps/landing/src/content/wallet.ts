import type { components } from "@jazlah/api-client";
import type { Locale } from "@/site";

export type WalletTxKind =
  components["schemas"]["WalletTransactionResponseDto"]["kind"];

type WalletDictionary = {
  metaTitle: string;
  title: string;
  balanceLabel: string;
  balanceSource: string;
  historyTitle: string;
  balanceAfter: (amount: string) => string;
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
  kinds: Record<WalletTxKind, string>;
};

export const walletCopy: Record<Locale, WalletDictionary> = {
  ar: {
    metaTitle: "المحفظة | جزلة",
    title: "المحفظة",
    balanceLabel: "رصيد المحفظة الحالي",
    balanceSource:
      "يُضاف رصيد المحفظة من المبالغ المستردة أو تعويضات خدمة العملاء، ويمكنك استخدامه عند إتمام الطلب.",
    historyTitle: "سجل الحركات",
    balanceAfter: (amount: string) => `الرصيد: ${amount}`,
    loadMore: "عرض المزيد",
    loadingMore: "جارٍ التحميل…",
    retry: "إعادة المحاولة",
    empty: {
      title: "لا توجد حركات في محفظتك بعد",
      description:
        "عند استرداد مبلغ أو استخدام رصيد المحفظة في طلب، ستظهر تفاصيل كل حركة هنا.",
      cta: "تصفح المنتجات",
    },
    error: {
      title: "تعذّر تحميل المحفظة",
      description: "حدث خطأ أثناء تحميل بيانات المحفظة. حاول مرة أخرى.",
      rateLimited: (seconds: string) => `حاول مجددًا بعد ${seconds} ثانية.`,
    },
    kinds: {
      admin_credit: "إضافة رصيد من الإدارة",
      admin_debit: "خصم رصيد من الإدارة",
      order_payment: "دفع طلب",
      payment_restored: "استعادة مبلغ محجوز",
      order_refund: "استرداد طلب",
      charity_payment: "مساهمة سهم الخير",
      visit_payment: "دفع رسوم زيارة",
      visit_refund: "استرداد رسوم زيارة",
      animal_deposit_payment: "دفع عربون حيوان",
      animal_deposit_refund: "استرداد عربون حيوان",
    },
  },
  en: {
    metaTitle: "Wallet | Jazla",
    title: "Wallet",
    balanceLabel: "Current wallet balance",
    balanceSource:
      "Your wallet balance comes from order refunds and customer support credits, and can be used at checkout.",
    historyTitle: "Transaction history",
    balanceAfter: (amount: string) => `Balance after: ${amount}`,
    loadMore: "Load more",
    loadingMore: "Loading…",
    retry: "Try again",
    empty: {
      title: "No wallet transactions yet",
      description:
        "Refunds, credits, and wallet payments on your orders will appear here.",
      cta: "Browse products",
    },
    error: {
      title: "Could not load your wallet",
      description: "Something went wrong while loading your wallet. Please try again.",
      rateLimited: (seconds: string) => `Try again in ${seconds} seconds.`,
    },
    kinds: {
      admin_credit: "Admin credit",
      admin_debit: "Admin debit",
      order_payment: "Order payment",
      payment_restored: "Payment restored",
      order_refund: "Order refund",
      charity_payment: "Sahm Al-Khair contribution",
      visit_payment: "Visit fee payment",
      visit_refund: "Visit fee refund",
      animal_deposit_payment: "Animal deposit payment",
      animal_deposit_refund: "Animal deposit refund",
    },
  },
};
