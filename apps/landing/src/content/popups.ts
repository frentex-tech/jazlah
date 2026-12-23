import type { Locale } from "@/site";

export type PopupsCopy = {
  close: string;
  openLink: string;
};

export const popupsCopy: Record<Locale, PopupsCopy> = {
  ar: {
    close: "إغلاق",
    openLink: "عرض التفاصيل",
  },
  en: {
    close: "Close",
    openLink: "View details",
  },
};
