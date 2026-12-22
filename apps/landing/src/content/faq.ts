import { landing } from "./landing";

// Facts only, taken from how the platform works today. The short list on the home page is landing.faq.
const [arPlace, arTime, arPay, arCut, arTrack, arJoin] = landing.ar.faq;
const [enPlace, enTime, enPay, enCut, enTrack, enJoin] = landing.en.faq;
export const faq = {
  ar: {
    lead: "إجابات سريعة عن الطلب والتوصيل والدفع والمتاجر على جزلة.",
    groups: [
      {
        title: "الطلب والمنتجات",
        items: [
          arCut,
          { q: "أقدر أطلب من أكثر من ملحمة في نفس السلة؟", a: "كل سلة تكون من ملحمة واحدة. إذا أضفت منتجًا من ملحمة ثانية نسألك أول قبل ما نستبدل السلة." },
          { q: "الأسعار تشمل الضريبة؟", a: "نعم، الأسعار المعروضة شاملة ضريبة القيمة المضافة 15%، ورسوم التوصيل تظهر لك في ملخص الطلب." },
          { q: "لازم أسجّل عشان أتصفّح؟", a: "لا. تصفّح وأضف للسلة كضيف، وتسجيل الدخول برقم جوالك يُطلب عند إتمام الطلب." },
        ],
      },
      { title: "التوصيل والدفع", items: [arPlace, arTime, arPay, arTrack] },
      { title: "أصحاب الملاحم", items: [arJoin] },
    ],
  },
  en: {
    lead: "Quick answers about ordering, delivery, payment and the stores on Jazla.",
    groups: [
      {
        title: "Ordering and products",
        items: [
          enCut,
          { q: "Can I order from more than one butcher in one basket?", a: "Each basket is from one butcher. If you add a product from another one, we ask you before replacing the basket." },
          { q: "Do prices include VAT?", a: "Yes. The prices you see include 15% VAT, and the delivery fee appears in your order summary." },
          { q: "Do I need an account to browse?", a: "No. Browse and fill your basket as a guest. You sign in with your mobile number when you check out." },
        ],
      },
      { title: "Delivery and payment", items: [enPlace, enTime, enPay, enTrack] },
      { title: "For butchers", items: [enJoin] },
    ],
  },
};
