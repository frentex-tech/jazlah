import type { Locale } from "@/site";

export const contact = {
  ar: {
    title: "تواصل معنا",
    description: "تواصل مع فريق جزلة للدعم والاستفسارات عن الطلبات، وطلبات المطاعم والكميات، وانضمام التجار.",
    intro: "حيّاك الله. اختر الطريقة اللي تناسبك، وحنا بخدمتك.",
    channels: { title: "كلّمنا مباشرة", whatsapp: "واتساب", phone: "اتصال", email: "البريد الإلكتروني" },
    tip: { title: "عشان نخدمك أسرع، اكتب لنا:", items: ["رقم جوالك المسجّل في جزلة", "رقم الطلب إن وُجد", "المشكلة باختصار، ومعها صورة إن أمكن"] },
    topics: {
      title: "وش موضوعك؟",
      order: { title: "مشكلة في طلب", text: "افتح طلبك وأرسل المشكلة منه، توصلنا ومعها كل تفاصيله." },
      bulk: { title: "مطاعم وكميات كبيرة", text: "أرسل لنا المدينة والكمية التقريبية والمواعيد، ونرجع لك.", subject: "طلب كميات" },
      join: { title: "عندك ملحمة أو حلال؟", text: "قدّم طلب الانضمام، ونراجعه ونرد عليك بالبريد." },
      faq: { title: "سؤال سريع", text: "جواب أغلب الأسئلة عن الطلب والتوصيل والدفع." },
    },
    button: { open: "تواصل معنا", close: "إغلاق", page: "كل طرق التواصل" },
    band: { title: "ما لقيت جوابك؟", text: "كلّمنا وحنا نساعدك." },
  },
  en: {
    title: "Contact us",
    description: "Contact the Jazla team for support and order questions, restaurant and bulk orders, and vendor applications.",
    intro: "Pick the way that suits you. We are here to help.",
    channels: { title: "Talk to us", whatsapp: "WhatsApp", phone: "Call", email: "Email" },
    tip: { title: "To help us reply faster, include:", items: ["The mobile number on your Jazla account", "The order number, if there is one", "The problem in short, with a photo if you can"] },
    topics: {
      title: "What is it about?",
      order: { title: "A problem with an order", text: "Open the order and report it there. It reaches us with all its details." },
      bulk: { title: "Restaurants and large quantities", text: "Send us your city, the rough quantity and the dates, and we will get back to you.", subject: "Bulk order" },
      join: { title: "Own a butcher shop or livestock?", text: "Apply to join. We review it and reply by email." },
      faq: { title: "A quick question", text: "Answers to most questions on ordering, delivery and payment." },
    },
    button: { open: "Contact us", close: "Close", page: "All the ways to reach us" },
    band: { title: "Did not find your answer?", text: "Talk to us and we will help." },
  },
} satisfies Record<Locale, unknown>;
