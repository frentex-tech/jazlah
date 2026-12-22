import type { Locale } from "@/site";

export const systemCopy = {
  ar: {
    notFound: {
      title: "الصفحة غير موجودة",
      body: "الرابط الذي فتحته غير متاح أو ربما تم نقله.",
      home: "الصفحة الرئيسية",
      products: "تصفّح المنتجات",
      orders: "طلباتي",
      categories: "تصفّح حسب الفئة",
    },
    error: {
      title: "حدث خطأ غير متوقع",
      body: "تعذّر إكمال طلبك حاليًا. حاول مرة أخرى أو ارجع للصفحة الرئيسية.",
      retry: "حاول مجددًا",
      home: "الصفحة الرئيسية",
    },
    offline: "لا يوجد اتصال بالإنترنت حاليًا. ستعود الصفحة للعمل فور عودة الاتصال.",
    loading: {
      products: "جارٍ تحميل المنتجات",
      product: "جارٍ تحميل تفاصيل المنتج",
    },
    support: {
      whatsapp: "واتساب",
      phone: "اتصل بنا",
    },
  },
  en: {
    notFound: {
      title: "Page not found",
      body: "The page you opened is not available or may have moved.",
      home: "Home",
      products: "Browse products",
      orders: "My orders",
      categories: "Shop by category",
    },
    error: {
      title: "Something went wrong",
      body: "We could not complete your request right now. Try again or return home.",
      retry: "Try again",
      home: "Home",
    },
    offline: "You’re currently offline. Things will resume once your connection returns.",
    loading: {
      products: "Loading products",
      product: "Loading product details",
    },
    support: {
      whatsapp: "WhatsApp",
      phone: "Call us",
    },
  },
} satisfies Record<Locale, unknown>;
