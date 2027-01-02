import { formatNumber } from "@jazlah/ui/format";
import type { Locale } from "@/site";

export type OrderStatusKey =
  | "pending_payment"
  | "new"
  | "confirmed"
  | "preparing"
  | "ready"
  | "picked_up"
  | "out_for_delivery"
  | "delivered"
  | "collected"
  | "cancelled"
  | "delivery_failed"
  | "returned";

export type PaymentStatusKey =
  | "initiated"
  | "authorized"
  | "captured"
  | "failed"
  | "cancelled"
  | "refunded"
  | "partially_refunded";

export type RefundStatusKey = "pending" | "succeeded" | "failed";

export type RefundDestinationKey = "wallet" | "original";

export type CancelReasonKey =
  | "changed_mind"
  | "change_address_or_time"
  | "better_price"
  | "preparation_delay"
  | "other";

export const ordersCopy = {
  ar: {
    title: "طلباتي",
    detailTitle: "تتبع الطلب",
    track: {
      title: "تتبع طلبك",
      lead: "كل طلباتك الجارية ووين وصلت. الصفحة تحدّث نفسها.",
      open: "كل تفاصيل الطلب",
      all: "كل طلباتي",
      empty: "ما عندك طلبات جارية",
      emptyText: "أول ما تطلب، تتابع طلبك من هنا خطوة بخطوة.",
      stops: ["استلمنا الطلب", "تم التأكيد", "قيد التجهيز", "في الطريق", "وصلك"],
      pickupStops: ["استلمنا الطلب", "تم التأكيد", "قيد التجهيز", "جاهز للاستلام", "استلمته"],
      now: (status: string, pickup: boolean) =>
        (
          ({
            pending_payment: "طلبك محفوظ وينتظر الدفع. كمّل الدفع عشان نبدأ فيه.",
            new: "طلبك وصل للمتجر، وننتظر تأكيده.",
            confirmed: "طلبك تأكّد، والمتجر بيجهزه في يومه.",
            preparing: "المتجر يجهّز طلبك الحين.",
            ready: pickup ? "طلبك جاهز. تقدر تستلمه من المتجر." : "طلبك جاهز، وينتظر المندوب.",
            picked_up: "المندوب استلم طلبك من المتجر.",
            out_for_delivery: "طلبك في الطريق إليك.",
            delivered: "وصلك طلبك. بالعافية!",
            collected: "استلمت طلبك. بالعافية!",
            cancelled: "هذا الطلب ملغي.",
            delivery_failed: "ما قدر المندوب يسلّم الطلب. تواصل معنا ونحلها لك.",
            returned: "هذا الطلب رجع للمتجر.",
          }) as Record<string, string>
        )[status] ?? "",
    },
    tabsLabel: "تصفية الطلبات",
    tabs: { current: "الحالية", past: "السابقة" },
    details: "التفاصيل",
    loadMore: "تحميل المزيد",
    loadingMore: "جاري التحميل...",
    empty: {
      title: "لا توجد طلبات بعد",
      description: "عند إتمام طلبك الأول سيظهر هنا مع حالة التوصيل لحظة بلحظة.",
      cta: "تسوّق الآن",
    },
    error: {
      title: "تعذّر تحميل الطلبات",
      description: "حدث خطأ مؤقت أثناء جلب بيانات الطلبات.",
      retry: "إعادة المحاولة",
      rateLimited: (seconds: string) =>
        `طلبات كثيرة جداً. حاول مرة أخرى بعد ${seconds} ثانية.`,
    },
    notFound: {
      title: "الطلب غير موجود",
      description: "لم نعثر على هذا الطلب في حسابك.",
      back: "العودة إلى طلباتي",
    },
    itemsCount: (n: number) =>
      n === 1 ? "صنف واحد" : `${formatNumber(n)} أصناف`,
    moreItems: (n: number) => `و${formatNumber(n)} أخرى`,
    orderNumber: (n: string) => `طلب رقم ${n}`,
    placedOn: (d: string) => `تاريخ الطلب: ${d}`,
    sections: {
      timeline: "حالة الطلب",
      delivery: "التوصيل والاستلام",
      items: "الأصناف",
      summary: "ملخص الفاتورة",
      payment: "الدفع",
      freshness: "توثيق الذبح والطزاجة",
      support: "هل تحتاج مساعدة في هذا الطلب؟ تواصل معنا على",
    },
    deliveryLabel: "التوصيل",
    pickupLabel: "الاستلام من الفرع",
    addressLabel: "العنوان",
    pickupPointLabel: "فرع الاستلام",
    courierLabel: "مندوب التوصيل",
    callCourier: "اتصال بالمندوب",
    dayLabel: "اليوم",
    slotLabel: "الفترة",
    notesLabel: "ملاحظات الطلب",
    cancelReasonLabel: "سبب الإلغاء",
    paymentExpired: "انتهت مهلة الدفع",
    itemOptions: {
      size: "الحجم",
      cutting: "التقطيع",
      packaging: "التغليف",
      without: "بدون",
      note: "ملاحظة",
      qty: (n: number) => `الكمية: ${formatNumber(n)}`,
    },
    packaging: {
      bags: "أكياس",
      boxes: "كراتين",
      vacuum: "فاكيوم (تفريغ هواء)",
      trays: "أطباق",
      none: "بدون تغليف",
    } as Record<string, string>,
    summary: {
      subtotal: "المجموع الفرعي",
      discount: "الخصم",
      points: "خصم النقاط",
      deposit: "العربون المدفوع",
      visitFeeCredit: "خصم رسوم الزيارة",
      delivery: "التوصيل",
      free: "مجاني",
      vat: "شامل ضريبة القيمة المضافة (15%)",
      total: "الإجمالي",
      viewAnimal: "عرض الحيوان المحجوز",
    },
    paymentMethodLabel: "طريقة الدفع",
    paymentStatusLabel: "حالة الدفع",
    walletPaidLabel: "المدفوع من المحفظة",
    cardOrCashPaidLabel: "المدفوع بالبطاقة أو نقداً",
    walletGivenBackLabel: "المُعاد إلى المحفظة",
    retryPayment: "إعادة محاولة الدفع",
    retryPaymentHint:
      "لم يكتمل الدفع الإلكتروني لهذا الطلب بعد. يمكنك إعادة المحاولة على نفس الطلب.",
    freshness: {
      slaughteredAt: "وقت الذبح",
      vetName: "الطبيب البيطري",
      vetStamp: "ختم الطبيب البيطري",
      photos: "صور التوثيق",
      photoAlt: (n: number) => `صورة توثيق الذبح رقم ${formatNumber(n)}`,
    },
    actions: {
      reportProblem: "الإبلاغ عن مشكلة",
      shareStory: "شارك قصتك مع هذا الطلب",
    },
    refunds: {
      title: "عمليات الاسترداد",
      destinations: {
        wallet: "المحفظة",
        original: "البطاقة الأصلية",
      } as Record<RefundDestinationKey, string>,
      statuses: {
        pending: "قيد المعالجة",
        succeeded: "تم الاسترداد",
        failed: "تعذّر الاسترداد",
      } as Record<RefundStatusKey, string>,
      pendingCardNote:
        "الاسترداد إلى البطاقة قيد المعالجة وقد يستغرق بعض الوقت حتى يظهر في كشف حسابك.",
    },
    cancel: {
      button: "إلغاء الطلب",
      dialogTitle: "تأكيد إلغاء الطلب",
      dialogBody: "هل أنت متأكد من رغبتك في إلغاء هذا الطلب؟",
      quoteError: "تعذّر تحميل تفاصيل الإلغاء. حاول مرة أخرى.",
      quoteRetry: "إعادة المحاولة",
      quoteItems: "قيمة الأصناف",
      quoteDelivery: "رسوم التوصيل",
      quoteFee: "رسوم الإلغاء",
      quoteRefund: "المبلغ المسترد",
      walletOnlyNote: "سيتم استرداد المبلغ إلى محفظة جزلة.",
      splitNote: "ما دفعته من المحفظة يعود إليها، والباقي إلى البطاقة.",
      reasonLabel: "سبب الإلغاء",
      noteLabel: "ملاحظة إضافية (اختياري)",
      notePlaceholder: "اكتب أي تفاصيل إضافية",
      refundLabel: "استرداد المبلغ إلى",
      refundWallet: "المحفظة (فوري)",
      refundCard: "البطاقة الأصلية",
      refundCardLast4: (last4: string) =>
        `البطاقة الأصلية (تنتهي بـ ${last4})`,
      confirm: "تأكيد الإلغاء",
      close: "تراجع",
      success: "تم إلغاء الطلب بنجاح.",
      failed: "تعذّر إلغاء الطلب. حاول مرة أخرى.",
      notAllowed:
        "لم يعد بالإمكان إلغاء هذا الطلب من الموقع. يرجى التواصل مع خدمة العملاء للمساعدة.",
      idempotencyChanged:
        "تغيّرت بيانات الإلغاء. يرجى المحاولة مرة أخرى.",
      featureDisabled: "خدمة إلغاء الطلبات غير متاحة حالياً.",
      reasons: {
        changed_mind: "غيّرت رأيي",
        change_address_or_time: "أرغب في تغيير العنوان أو الموعد",
        better_price: "وجدت سعراً أفضل",
        preparation_delay: "تأخر التجهيز",
        other: "سبب آخر",
      } as Record<CancelReasonKey, string>,
    },
    statuses: {
      pending_payment: "بانتظار الدفع",
      new: "طلب جديد",
      confirmed: "تم التأكيد",
      preparing: "قيد التجهيز",
      ready: "جاهز",
      picked_up: "تم الاستلام من المتجر",
      out_for_delivery: "في الطريق",
      delivered: "تم التسليم",
      collected: "تم الاستلام",
      cancelled: "ملغي",
      delivery_failed: "تعذّر التوصيل",
      returned: "مُرتجع",
    } as Record<OrderStatusKey, string>,
    timelineLabels: {
      pending_payment: "بانتظار الدفع",
      new: "تم استلام الطلب",
      confirmed: "تم التأكيد",
      preparing: "قيد التجهيز",
      readyDelivery: "جاهز للتوصيل",
      readyPickup: "جاهز للاستلام",
      picked_up: "استلمه المندوب",
      out_for_delivery: "في الطريق إليك",
      delivered: "تم التسليم",
      collected: "تم الاستلام",
      cancelled: "تم الإلغاء",
      delivery_failed: "تعذّر التوصيل",
      returned: "تم الإرجاع",
    },
    paymentStatuses: {
      initiated: "بانتظار الدفع",
      authorized: "مفوّض",
      captured: "مدفوع",
      failed: "فشل الدفع",
      cancelled: "ملغي",
      refunded: "مُسترد",
      partially_refunded: "مُسترد جزئياً",
      cod: "الدفع عند الاستلام",
      wallet: "من المحفظة بالكامل",
    } as Record<PaymentStatusKey | "cod" | "wallet", string>,
  },
  en: {
    title: "My orders",
    detailTitle: "Track order",
    track: {
      title: "Track your order",
      lead: "Every order in progress and where it is now. This page updates itself.",
      open: "Full order details",
      all: "All my orders",
      empty: "No orders in progress",
      emptyText: "Once you order, you can follow it here step by step.",
      stops: ["Received", "Confirmed", "Preparing", "On its way", "Delivered"],
      pickupStops: ["Received", "Confirmed", "Preparing", "Ready for pickup", "Collected"],
      now: (status: string, pickup: boolean) =>
        (
          ({
            pending_payment: "Your order is saved and waiting for payment. Pay to get it started.",
            new: "Your order reached the store and is waiting to be confirmed.",
            confirmed: "Your order is confirmed. The store will prepare it for its day.",
            preparing: "The store is preparing your order now.",
            ready: pickup ? "Your order is ready. Collect it from the store." : "Your order is ready and waiting for the courier.",
            picked_up: "The courier collected your order from the store.",
            out_for_delivery: "Your order is on its way to you.",
            delivered: "Your order was delivered. Enjoy!",
            collected: "You collected your order. Enjoy!",
            cancelled: "This order was cancelled.",
            delivery_failed: "The courier could not deliver this order. Contact us and we will sort it out.",
            returned: "This order went back to the store.",
          }) as Record<string, string>
        )[status] ?? "",
    },
    tabsLabel: "Filter orders",
    tabs: { current: "Current", past: "Past" },
    details: "Details",
    loadMore: "Load more",
    loadingMore: "Loading...",
    empty: {
      title: "No orders yet",
      description:
        "Once you place your first order, you can track it here live.",
      cta: "Shop now",
    },
    error: {
      title: "Could not load orders",
      description: "A temporary error occurred while fetching your orders.",
      retry: "Try again",
      rateLimited: (seconds: string) =>
        `Too many requests. Please try again in ${seconds} seconds.`,
    },
    notFound: {
      title: "Order not found",
      description: "We could not find this order in your account.",
      back: "Back to my orders",
    },
    itemsCount: (n: number) =>
      n === 1 ? "1 item" : `${formatNumber(n)} items`,
    moreItems: (n: number) => `+${formatNumber(n)} more`,
    orderNumber: (n: string) => `Order ${n}`,
    placedOn: (d: string) => `Placed on ${d}`,
    sections: {
      timeline: "Order status",
      delivery: "Delivery & pickup",
      items: "Items",
      summary: "Price summary",
      payment: "Payment",
      freshness: "Slaughter & freshness proof",
      support: "Need help with this order? Contact us at",
    },
    deliveryLabel: "Delivery",
    pickupLabel: "Branch pickup",
    addressLabel: "Address",
    pickupPointLabel: "Pickup branch",
    courierLabel: "Delivery courier",
    callCourier: "Call courier",
    dayLabel: "Day",
    slotLabel: "Time slot",
    notesLabel: "Order notes",
    cancelReasonLabel: "Cancellation reason",
    paymentExpired: "The payment window ended",
    itemOptions: {
      size: "Size",
      cutting: "Cutting",
      packaging: "Packaging",
      without: "Without",
      note: "Note",
      qty: (n: number) => `Qty: ${formatNumber(n)}`,
    },
    packaging: {
      bags: "Bags",
      boxes: "Boxes",
      vacuum: "Vacuum sealed",
      trays: "Trays",
      none: "No packaging",
    } as Record<string, string>,
    summary: {
      subtotal: "Subtotal",
      discount: "Discount",
      points: "Points discount",
      deposit: "Deposit paid",
      visitFeeCredit: "Visit fee credit",
      delivery: "Delivery",
      free: "Free",
      vat: "Includes 15% VAT",
      total: "Total",
      viewAnimal: "View reserved animal",
    },
    paymentMethodLabel: "Payment method",
    paymentStatusLabel: "Payment status",
    walletPaidLabel: "Paid from wallet",
    cardOrCashPaidLabel: "Paid by card or cash",
    walletGivenBackLabel: "Returned to wallet",
    retryPayment: "Retry payment",
    retryPaymentHint:
      "Online payment for this order did not complete. You can retry on the same order.",
    freshness: {
      slaughteredAt: "Slaughter time",
      vetName: "Veterinarian",
      vetStamp: "Veterinarian stamp",
      photos: "Proof photos",
      photoAlt: (n: number) => `Freshness proof photo ${formatNumber(n)}`,
    },
    actions: {
      reportProblem: "Report a problem",
      shareStory: "Share your story",
    },
    refunds: {
      title: "Refunds",
      destinations: {
        wallet: "Wallet",
        original: "Original card",
      } as Record<RefundDestinationKey, string>,
      statuses: {
        pending: "Pending",
        succeeded: "Succeeded",
        failed: "Failed",
      } as Record<RefundStatusKey, string>,
      pendingCardNote:
        "Your card refund is being processed and may take some time to appear on your statement.",
    },
    cancel: {
      button: "Cancel order",
      dialogTitle: "Confirm order cancellation",
      dialogBody: "Are you sure you want to cancel this order?",
      quoteError: "Could not load cancellation details. Please try again.",
      quoteRetry: "Try again",
      quoteItems: "Items",
      quoteDelivery: "Delivery fee",
      quoteFee: "Cancellation fee",
      quoteRefund: "Refund total",
      walletOnlyNote: "Your refund will be credited to your Jazla wallet.",
      splitNote:
        "What you paid from the wallet goes back to it, and the rest to the card.",
      reasonLabel: "Reason",
      noteLabel: "Additional note (optional)",
      notePlaceholder: "Add any details",
      refundLabel: "Refund to",
      refundWallet: "Wallet (instant)",
      refundCard: "Original card",
      refundCardLast4: (last4: string) =>
        `Original card (ending in ${last4})`,
      confirm: "Confirm cancellation",
      close: "Keep order",
      success: "Your order has been cancelled.",
      failed: "Could not cancel this order. Please try again.",
      notAllowed:
        "This order can no longer be cancelled online. Please contact customer support for help.",
      idempotencyChanged:
        "The cancellation details changed. Please try again.",
      featureDisabled: "Order cancellation is not available right now.",
      reasons: {
        changed_mind: "Changed my mind",
        change_address_or_time: "Need to change address or time",
        better_price: "Found a better price",
        preparation_delay: "Preparation delay",
        other: "Other",
      } as Record<CancelReasonKey, string>,
    },
    statuses: {
      pending_payment: "Pending payment",
      new: "New",
      confirmed: "Confirmed",
      preparing: "Preparing",
      ready: "Ready",
      picked_up: "Picked up",
      out_for_delivery: "Out for delivery",
      delivered: "Delivered",
      collected: "Collected",
      cancelled: "Cancelled",
      delivery_failed: "Delivery failed",
      returned: "Returned",
    } as Record<OrderStatusKey, string>,
    timelineLabels: {
      pending_payment: "Pending payment",
      new: "Order received",
      confirmed: "Confirmed",
      preparing: "Preparing",
      readyDelivery: "Ready for delivery",
      readyPickup: "Ready for pickup",
      picked_up: "Picked up by courier",
      out_for_delivery: "Out for delivery",
      delivered: "Delivered",
      collected: "Collected",
      cancelled: "Cancelled",
      delivery_failed: "Delivery failed",
      returned: "Returned",
    },
    paymentStatuses: {
      initiated: "Pending payment",
      authorized: "Authorized",
      captured: "Paid",
      failed: "Payment failed",
      cancelled: "Cancelled",
      refunded: "Refunded",
      partially_refunded: "Partially refunded",
      cod: "Cash on delivery",
      wallet: "Paid in full from wallet",
    } as Record<PaymentStatusKey | "cod" | "wallet", string>,
  },
} satisfies Record<Locale, unknown>;
