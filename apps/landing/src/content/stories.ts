import type { Locale } from "@/site";

export type StoriesCopy = {
  feedTitle: string;
  feedSubtitle: string;
  feedEmptyTitle: string;
  feedEmptyBody: string;
  feedErrorTitle: string;
  feedErrorBody: string;
  rateLimited: (seconds: string) => string;
  retry: string;
  loadMore: string;
  loadingMore: string;
  openStory: (name: string) => string;
  myStoriesTitle: string;
  myStoriesEmpty: string;
  myStoriesError: string;
  orderLabel: (number: string) => string;
  viewsLabel: (count: number) => string;
  rejectionReasonLabel: string;
  statuses: {
    pending: string;
    approved: string;
    expired: string;
    rejected: string;
    hidden: string;
  };
  newTitle: string;
  newSubtitle: string;
  backToStories: string;
  backToOrders: string;
  backToOrder: string;
  missingOrderTitle: string;
  missingOrderBody: string;
  orderNotFoundTitle: string;
  orderNotFoundBody: string;
  orderNotDeliveredTitle: string;
  orderNotDeliveredBody: string;
  alreadyExistsTitle: string;
  alreadyExistsBody: string;
  mediaLabel: string;
  mediaHint: string;
  pickMedia: string;
  removeMedia: string;
  uploadingMedia: string;
  retryUpload: string;
  previewHeading: string;
  captionLabel: string;
  captionPlaceholder: string;
  captionCounter: (count: number, max: number) => string;
  submit: string;
  submitting: string;
  postedPreTitle: string;
  postedPreBody: string;
  postedPostTitle: string;
  postedPostBody: string;
  viewStories: string;
  errors: {
    fileType: string;
    fileSize: string;
    videoDuration: string;
    videoUnreadable: string;
    uploadFailed: string;
    mediaRejected: string;
    mediaNotReady: string;
    storyExists: string;
    orderNotDelivered: string;
    generic: string;
  };
};

export const storiesCopy: Record<Locale, StoriesCopy> = {
  ar: {
    feedTitle: "قصص الاستلام",
    feedSubtitle: "صور ومقاطع حقيقية لطلبات عملاء جزلة بعد استلامها.",
    feedEmptyTitle: "لا توجد قصص حالياً",
    feedEmptyBody: "ستظهر هنا قصص العملاء فور نشرها.",
    feedErrorTitle: "تعذّر تحميل القصص",
    feedErrorBody: "حدث خطأ أثناء تحميل القصص. جرّب مرة أخرى.",
    rateLimited: (s) => `محاولات كثيرة. انتظر ${s} ثانية ثم جرّب مرة أخرى.`,
    retry: "إعادة المحاولة",
    loadMore: "عرض المزيد",
    loadingMore: "جاري التحميل…",
    openStory: (name) => `فتح قصة ${name}`,
    myStoriesTitle: "قصصي",
    myStoriesEmpty: "لم تنشر أي قصة بعد.",
    myStoriesError: "تعذّر تحميل قصصك.",
    orderLabel: (n) => `طلب #${n}`,
    viewsLabel: (c) => `${c} مشاهدة`,
    rejectionReasonLabel: "سبب الرفض",
    statuses: {
      pending: "قيد المراجعة",
      approved: "منشورة",
      expired: "منتهية",
      rejected: "مرفوضة",
      hidden: "مخفية",
    },
    newTitle: "شارك قصة طلبك",
    newSubtitle: "أضف صورة أو مقطع فيديو قصير للطلب الذي استلمته.",
    backToStories: "كل القصص",
    backToOrders: "العودة للطلبات",
    backToOrder: "العودة للطلب",
    missingOrderTitle: "اختر طلباً أولاً",
    missingOrderBody: "يمكنك نشر قصة فقط من صفحة طلب تم استلامه.",
    orderNotFoundTitle: "الطلب غير موجود",
    orderNotFoundBody: "تعذّر العثور على هذا الطلب في حسابك.",
    orderNotDeliveredTitle: "الطلب لم يُستلم بعد",
    orderNotDeliveredBody:
      "يمكنك نشر قصة بعد توصيل الطلب أو استلامه فقط.",
    alreadyExistsTitle: "تم نشر قصة لهذا الطلب مسبقاً",
    alreadyExistsBody: "يسمح بنشر قصة واحدة فقط لكل طلب.",
    mediaLabel: "الصورة أو الفيديو",
    mediaHint: "صورة (JPEG أو PNG أو WebP) أو فيديو MP4 حتى 30 ميجابايت وبمدة لا تتجاوز 30 ثانية.",
    pickMedia: "اختر ملفاً",
    removeMedia: "إزالة",
    uploadingMedia: "جاري الرفع…",
    retryUpload: "إعادة رفع الملف",
    previewHeading: "معاينة قبل النشر",
    captionLabel: "تعليقك (اختياري)",
    captionPlaceholder: "اكتب رأيك في الطلب…",
    captionCounter: (c, max) => `${c} / ${max}`,
    submit: "نشر القصة",
    submitting: "جاري النشر…",
    postedPreTitle: "تم إرسال قصتك للمراجعة",
    postedPreBody: "ستظهر قصتك للجميع فور اعتمادها من فريق المراجعة.",
    postedPostTitle: "تم نشر قصتك بنجاح",
    postedPostBody: "قصتك أصبحت ظاهرة الآن في صفحة قصص الاستلام.",
    viewStories: "عرض قصص الاستلام",
    errors: {
      fileType: "نوع الملف غير مدعوم. اختر صورة JPEG أو PNG أو WebP أو فيديو MP4.",
      fileSize: "حجم الملف أكبر من الحد المسموح (30 ميجابايت).",
      videoDuration: "مدة الفيديو تتجاوز 30 ثانية. اختر مقطعاً أقصر.",
      videoUnreadable: "تعذّر قراءة مدة الفيديو. جرّب ملف MP4 آخر.",
      uploadFailed: "فشل رفع الملف. يمكنك إعادة المحاولة دون فقدان تعليقك.",
      mediaRejected: "رُفض الملف لأنه لا يطابق الشروط (النوع أو الحجم أو المدة). اختر ملفاً آخر.",
      mediaNotReady: "الملف لم يكتمل تأكيده بعد. أعد الرفع ثم حاول مرة أخرى.",
      storyExists: "لقد نشرت قصة لهذا الطلب بالفعل.",
      orderNotDelivered: "لا يمكن نشر قصة قبل استلام الطلب.",
      generic: "حدث خطأ غير متوقع. جرّب مرة أخرى.",
    },
  },
  en: {
    feedTitle: "Pickup stories",
    feedSubtitle: "Real photos and short clips from Jazla customers after receiving their orders.",
    feedEmptyTitle: "No stories yet",
    feedEmptyBody: "Customer stories will appear here as soon as they are published.",
    feedErrorTitle: "Could not load stories",
    feedErrorBody: "Something went wrong while loading stories. Please try again.",
    rateLimited: (s) => `Too many requests. Please wait ${s} seconds and try again.`,
    retry: "Try again",
    loadMore: "Load more",
    loadingMore: "Loading…",
    openStory: (name) => `Open ${name}'s story`,
    myStoriesTitle: "My stories",
    myStoriesEmpty: "You haven't posted any stories yet.",
    myStoriesError: "Could not load your stories.",
    orderLabel: (n) => `Order #${n}`,
    viewsLabel: (c) => `${c} views`,
    rejectionReasonLabel: "Reason",
    statuses: {
      pending: "Under review",
      approved: "Live",
      expired: "Expired",
      rejected: "Rejected",
      hidden: "Hidden",
    },
    newTitle: "Share your order story",
    newSubtitle: "Add a photo or a short video of the order you received.",
    backToStories: "All stories",
    backToOrders: "Back to orders",
    backToOrder: "Back to order",
    missingOrderTitle: "Choose an order first",
    missingOrderBody: "You can only post a story from a delivered or collected order.",
    orderNotFoundTitle: "Order not found",
    orderNotFoundBody: "We could not find this order in your account.",
    orderNotDeliveredTitle: "Order not received yet",
    orderNotDeliveredBody:
      "You can post a story once your order has been delivered or collected.",
    alreadyExistsTitle: "Story already posted",
    alreadyExistsBody: "Only one story can be posted per order.",
    mediaLabel: "Photo or video",
    mediaHint: "JPEG, PNG, WebP photo or MP4 video up to 30 MiB and at most 30 seconds.",
    pickMedia: "Choose file",
    removeMedia: "Remove",
    uploadingMedia: "Uploading…",
    retryUpload: "Retry upload",
    previewHeading: "Preview before posting",
    captionLabel: "Caption (optional)",
    captionPlaceholder: "Share what you thought of your order…",
    captionCounter: (c, max) => `${c} / ${max}`,
    submit: "Post story",
    submitting: "Posting…",
    postedPreTitle: "Story sent for review",
    postedPreBody: "Your story will appear in the feed once our team approves it.",
    postedPostTitle: "Your story is live",
    postedPostBody: "Your story is now visible in the pickup stories feed.",
    viewStories: "View pickup stories",
    errors: {
      fileType: "File type not supported. Choose a JPEG, PNG, WebP image or an MP4 video.",
      fileSize: "File exceeds the 30 MiB size limit.",
      videoDuration: "Video is longer than 30 seconds. Please choose a shorter clip.",
      videoUnreadable: "Could not read video duration. Please try another MP4 file.",
      uploadFailed: "Upload failed. You can retry without losing your caption.",
      mediaRejected: "The file was rejected because it does not meet requirements. Please choose another file.",
      mediaNotReady: "The file is not confirmed yet. Please retry the upload.",
      storyExists: "You have already posted a story for this order.",
      orderNotDelivered: "You can only post a story after receiving your order.",
      generic: "Something went wrong. Please try again.",
    },
  },
};
