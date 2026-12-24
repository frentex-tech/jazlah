import type { Locale } from "@/site";

// Facts only, taken from how the platform works today.
export const about = {
  ar: {
    title: "ذبيحتك من ملحمة تختارها أنت",
    text: "جزلة تجمع ملاحم وتجار مواشي في مكان واحد. تشوف وش عند كل واحد وبكم، تختار ذبيحتك وتقطيعها، وتوصلك لين بابك.",
    start: "ابدأ التسوق",
    animals: [
      { image: "lamb", name: "غنم وماعز" },
      { image: "veal", name: "عجل" },
      { image: "camel", name: "حاشي" },
    ],
    promiseTitle: "وش يفرق معك في جزلة",
    promises: [
      { title: "السعر قدامك من البداية", text: "كل حجم بسعره شامل الضريبة، ورسوم التوصيل تظهر لك قبل ما تأكد الطلب." },
      { title: "التقطيع على كيفك", text: "تختار طريقة التقطيع والتغليف، ووش تبي ينشال من الذبيحة، والملحمة تجهزها مثل ما طلبت." },
      { title: "تعرف وين وصل طلبك", text: "من تأكيد الطلب إلى التجهيز والتوصيل، كل مرحلة تظهر لك في صفحة الطلب." },
    ],
    promiseAlt: "جزار يقطع اللحم على لوح خشبي",
  },
  en: {
    title: "Your animal, from a butcher you choose",
    text: "Jazla brings butchers and livestock traders together in one place. See what each one has and for how much, pick your animal and how it is cut, and get it at your door.",
    start: "Start shopping",
    animals: [
      { image: "lamb", name: "Lamb and goat" },
      { image: "veal", name: "Veal" },
      { image: "camel", name: "Camel" },
    ],
    promiseTitle: "What Jazla does for you",
    promises: [
      { title: "The price is clear from the start", text: "Every size has its price with VAT included, and you see the delivery fee before you confirm." },
      { title: "Cut the way you like it", text: "Choose the cutting, the packing and what to leave out, and the butcher prepares it as you asked." },
      { title: "You know where your order is", text: "From confirmation to preparation and delivery, every step shows on your order page." },
    ],
    promiseAlt: "A butcher cutting meat on a wooden board",
  },
} satisfies Record<Locale, unknown>;
