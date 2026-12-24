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
  },
} satisfies Record<Locale, unknown>;
