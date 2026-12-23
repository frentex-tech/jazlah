import { formatNumber } from "@jazlah/ui/format";
import type { Locale } from "@/site";

export type ComplaintTypeKey =
  | "product_quality"
  | "missing_items"
  | "late_delivery"
  | "other";

export type ComplaintStatusKey =
  | "open"
  | "in_review"
  | "resolved"
  | "rejected";

export type ComplaintRefundDestinationKey = "card" | "wallet";

export const complaintsCopy = {
  ar: {
    listTitle: "الشكاوى",
    detailTitle: "تفاصيل الشكوى",
    formTitle: "الإبلاغ عن مشكلة",
    backToList: "العودة إلى الشكاوى",
    backToOrder: "العودة إلى الطلب",
    details: "التفاصيل",
    loadMore: "تحميل المزيد",
    loadingMore: "جاري التحميل...",
    orderLabel: "رقم الطلب",
    typeLabel: "نوع المشكلة",
    statusLabel: "الحالة",
    createdAtLabel: "تاريخ الإرسال",
    resolvedAtLabel: "تاريخ الإغلاق",
    descriptionLabel: "تفاصيل المشكلة",
    photosLabel: "الصور المرفقة",
    photoAlt: (n: number) => `صورة مرفقة رقم ${formatNumber(n)}`,
    replyTitle: "رد خدمة العملاء",
    refundTitle: "الاسترداد",
    refundAmountLabel: "المبلغ المسترد",
    refundDestinationLabel: "وجهة الاسترداد",
    refundDestinations: {
      wallet: "المحفظة",
      card: "البطاقة الأصلية",
    } as Record<ComplaintRefundDestinationKey, string>,
    types: {
      product_quality: "جودة المنتج",
      missing_items: "أصناف ناقصة",
      late_delivery: "تأخر التوصيل",
      other: "أخرى",
    } as Record<ComplaintTypeKey, string>,
    statuses: {
      open: "مفتوحة",
      in_review: "قيد المراجعة",
      resolved: "تم الحل",
      rejected: "مرفوضة",
    } as Record<ComplaintStatusKey, string>,
    empty: {
      title: "لا توجد شكاوى",
      description:
        "إذا واجهت أي مشكلة في طلب مستلم يمكنك الإبلاغ عنها من صفحة تفاصيل الطلب.",
      cta: "عرض طلباتي",
    },
    notFound: {
      title: "الشكوى غير موجودة",
      description: "لم نعثر على هذه الشكوى في حسابك.",
      back: "العودة إلى الشكاوى",
    },
    error: {
      title: "تعذّر تحميل الشكاوى",
      detailTitle: "تعذّر تحميل الشكوى",
      description: "حدث خطأ مؤقت أثناء جلب البيانات.",
      retry: "إعادة المحاولة",
      rateLimited: (seconds: string) =>
        `طلبات كثيرة جداً. حاول مرة أخرى بعد ${seconds} ثانية.`,
    },
    form: {
      required: "مطلوب",
      typeLabel: "نوع المشكلة",
      descriptionLabel: "وصف المشكلة",
      descriptionPlaceholder:
        "اشرح المشكلة بالتفصيل لنساعدك بأسرع وقت (من 10 إلى 1000 حرف)...",
      descriptionCounter: (used: number, max: number) =>
        `${formatNumber(used)} / ${formatNumber(max)}`,
      photosLabel: "صور توضيحية (اختياري، حتى 5 صور)",
      photosHint:
        "الأنواع المقبولة: JPG وPNG وWebP وHEIC، بحد أقصى 30 ميجابايت لكل صورة.",
      pickPhotos: "إضافة صور",
      removePhoto: (name: string) => `حذف ${name}`,
      uploadingPhoto: "جاري رفع الصورة...",
      retryPhoto: (name: string) => `إعادة رفع ${name}`,
      waitingUploads: "يرجى انتظار اكتمال رفع جميع الصور قبل الإرسال.",
      fixFailedUploads:
        "أعد محاولة رفع الصور التي فشلت أو احذفها قبل الإرسال.",
      submit: "إرسال الشكوى",
      success: "تم إرسال شكواك بنجاح.",
      validation: {
        descriptionMin: "يرجى كتابة وصف لا يقل عن 10 أحرف.",
        descriptionMax: "يجب ألا يتجاوز الوصف 1000 حرف.",
      },
      reject: {
        type: (name: string) =>
          `${name}: نوع الملف غير مدعوم. اختر JPG أو PNG أو WebP أو HEIC.`,
        size: (name: string) =>
          `${name}: حجم الملف يتجاوز الحد المسموح (30 ميجابايت).`,
        count: (name: string) =>
          `${name}: الحد الأقصى هو 5 صور فقط.`,
      },
      uploadError: {
        typeNotAllowed: "نوع الملف غير مدعوم.",
        rejected: "تم رفض الملف لعدم استيفاء الشروط. اختر ملفاً آخر.",
        rateLimited: (seconds: string) =>
          `طلبات كثيرة جداً. حاول مرة أخرى بعد ${seconds} ثانية.`,
        generic: "فشل رفع الصورة. يمكنك إعادة المحاولة.",
      },
      errors: {
        windowClosed: "انتهت المهلة المسموحة لتقديم شكوى على هذا الطلب.",
        alreadyOpen: "لديك شكوى مفتوحة بالفعل لهذا الطلب. جاري فتحها...",
        mediaNotReady:
          "إحدى الصور لم تكتمل بعد. يرجى إعادة رفعها والمحاولة مرة أخرى.",
        idempotencyChanged: "تغيّرت بيانات الشكوى. يرجى المحاولة مرة أخرى.",
        featureDisabled: "خدمة الشكاوى غير متاحة حالياً.",
        submitFailed: "تعذّر إرسال الشكوى. حاول مرة أخرى.",
      },
    },
  },
  en: {
    listTitle: "Complaints",
    detailTitle: "Complaint details",
    formTitle: "Report a problem",
    backToList: "Back to complaints",
    backToOrder: "Back to order",
    details: "Details",
    loadMore: "Load more",
    loadingMore: "Loading...",
    orderLabel: "Order number",
    typeLabel: "Problem type",
    statusLabel: "Status",
    createdAtLabel: "Submitted on",
    resolvedAtLabel: "Closed on",
    descriptionLabel: "Description",
    photosLabel: "Attached photos",
    photoAlt: (n: number) => `Attached photo ${formatNumber(n)}`,
    replyTitle: "Support reply",
    refundTitle: "Refund",
    refundAmountLabel: "Refund amount",
    refundDestinationLabel: "Refund destination",
    refundDestinations: {
      wallet: "Wallet",
      card: "Original card",
    } as Record<ComplaintRefundDestinationKey, string>,
    types: {
      product_quality: "Product quality",
      missing_items: "Missing items",
      late_delivery: "Late delivery",
      other: "Other",
    } as Record<ComplaintTypeKey, string>,
    statuses: {
      open: "Open",
      in_review: "In review",
      resolved: "Resolved",
      rejected: "Rejected",
    } as Record<ComplaintStatusKey, string>,
    empty: {
      title: "No complaints",
      description:
        "If you experience any issue with a received order, you can report it from the order details page.",
      cta: "View my orders",
    },
    notFound: {
      title: "Complaint not found",
      description: "We could not find this complaint in your account.",
      back: "Back to complaints",
    },
    error: {
      title: "Could not load complaints",
      detailTitle: "Could not load complaint",
      description: "A temporary error occurred while fetching data.",
      retry: "Try again",
      rateLimited: (seconds: string) =>
        `Too many requests. Please try again in ${seconds} seconds.`,
    },
    form: {
      required: "Required",
      typeLabel: "Problem type",
      descriptionLabel: "Problem description",
      descriptionPlaceholder:
        "Describe what happened so we can help quickly (10 to 1000 characters)...",
      descriptionCounter: (used: number, max: number) =>
        `${formatNumber(used)} / ${formatNumber(max)}`,
      photosLabel: "Photos (optional, up to 5)",
      photosHint: "Accepted types: JPG, PNG, WebP, HEIC. Max 30 MB per photo.",
      pickPhotos: "Add photos",
      removePhoto: (name: string) => `Remove ${name}`,
      uploadingPhoto: "Uploading photo...",
      retryPhoto: (name: string) => `Retry ${name}`,
      waitingUploads: "Please wait until all photos finish uploading.",
      fixFailedUploads: "Retry or remove failed photos before submitting.",
      submit: "Submit complaint",
      success: "Your complaint has been submitted.",
      validation: {
        descriptionMin: "Please write at least 10 characters.",
        descriptionMax: "Description must be 1000 characters or fewer.",
      },
      reject: {
        type: (name: string) =>
          `${name}: unsupported file type. Choose JPG, PNG, WebP, or HEIC.`,
        size: (name: string) =>
          `${name}: file exceeds the maximum size (30 MB).`,
        count: (name: string) => `${name}: maximum of 5 photos allowed.`,
      },
      uploadError: {
        typeNotAllowed: "File type is not supported.",
        rejected: "The file was rejected. Please choose another file.",
        rateLimited: (seconds: string) =>
          `Too many requests. Please try again in ${seconds} seconds.`,
        generic: "Photo upload failed. You can retry.",
      },
      errors: {
        windowClosed:
          "The window to submit a complaint for this order has closed.",
        alreadyOpen:
          "You already have an open complaint for this order. Opening it...",
        mediaNotReady:
          "One of the photos is not ready yet. Please upload it again.",
        idempotencyChanged: "The complaint details changed. Please try again.",
        featureDisabled: "Complaints are not available right now.",
        submitFailed: "Could not submit your complaint. Please try again.",
      },
    },
  },
} satisfies Record<Locale, unknown>;
