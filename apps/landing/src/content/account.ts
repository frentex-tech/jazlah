import type { Locale } from "@/site";

export const accountCopy = {
  ar: {
    navLabel: "أقسام الحساب",
    profile: "الملف الشخصي",
    orders: "طلباتي",
    wallet: "المحفظة",
    points: "نقاط الولاء",
    complaints: "الشكاوى",
    charityContributions: "مساهمات سهم الخير",
    addresses: "العناوين",
    notifications: "الإشعارات",
    backToAccount: "العودة إلى حسابي",
  },
  en: {
    navLabel: "Account sections",
    profile: "Profile",
    orders: "Orders",
    wallet: "Wallet",
    points: "Loyalty points",
    complaints: "Complaints",
    charityContributions: "Sahm Al-Khair",
    addresses: "Addresses",
    notifications: "Notifications",
    backToAccount: "Back to my account",
  },
} satisfies Record<Locale, unknown>;
