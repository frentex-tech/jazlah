import type { LocalizedText } from '@common/i18n/localized-text.type';

/** The names to show for the snapshot fields audit entries record; a field not listed shows its key. */
export const AUDIT_FIELD_LABELS: Readonly<Record<string, LocalizedText>> = {
  status: { ar: 'الحالة', en: 'Status' },
  blockedReason: { ar: 'سبب الحظر', en: 'Block reason' },
  'deliveryWindow.start': {
    ar: 'بداية نافذة التوصيل',
    en: 'Delivery window start',
  },
  'deliveryWindow.end': {
    ar: 'نهاية نافذة التوصيل',
    en: 'Delivery window end',
  },
  'cutoffs.readyMeat.time': {
    ar: 'وقت الإغلاق: اللحم الجاهز',
    en: 'Ready meat cut-off time',
  },
  'cutoffs.readyMeat.leadDays': {
    ar: 'أيام التجهيز: اللحم الجاهز',
    en: 'Ready meat lead days',
  },
  'cutoffs.carcass.time': {
    ar: 'وقت الإغلاق: الذبائح',
    en: 'Carcasses cut-off time',
  },
  'cutoffs.carcass.leadDays': {
    ar: 'أيام التجهيز: الذبائح',
    en: 'Carcasses lead days',
  },
  'cutoffs.cooked.time': {
    ar: 'وقت الإغلاق: المطبوخ',
    en: 'Cooked cut-off time',
  },
  'cutoffs.cooked.leadDays': {
    ar: 'أيام التجهيز: المطبوخ',
    en: 'Cooked lead days',
  },
  'cutoffs.occasion.time': {
    ar: 'وقت الإغلاق: المناسبات',
    en: 'Occasions cut-off time',
  },
  'cutoffs.occasion.leadDays': {
    ar: 'أيام التجهيز: المناسبات',
    en: 'Occasions lead days',
  },
  'cutoffs.adha.time': { ar: 'وقت الإغلاق: الأضاحي', en: 'Adha cut-off time' },
  'cutoffs.adha.leadDays': {
    ar: 'أيام التجهيز: الأضاحي',
    en: 'Adha lead days',
  },
  'defaultCapacity.ordersPerDay': {
    ar: 'الطلبات في اليوم',
    en: 'Orders per day',
  },
  'defaultCapacity.carcassesPerDay': {
    ar: 'الذبائح في اليوم',
    en: 'Carcasses per day',
  },
  'cod.enabled': { ar: 'الدفع عند الاستلام', en: 'Cash on delivery' },
  'cod.maxOrderHalalas': {
    ar: 'حد الدفع عند الاستلام (هللة)',
    en: 'Cash on delivery cap (halalas)',
  },
  'cod.allowedOrderTypes': {
    ar: 'أنواع الطلبات المسموحة بالدفع عند الاستلام',
    en: 'Cash on delivery order types',
  },
  'cod.confirmation': {
    ar: 'تأكيد الدفع عند الاستلام',
    en: 'Cash on delivery confirmation',
  },
  bookingHorizonDays: { ar: 'أيام الحجز المسبق', en: 'Booking horizon (days)' },
  minOrderHalalas: {
    ar: 'الحد الأدنى للطلب (هللة)',
    en: 'Minimum order (halalas)',
  },
  deliveryFeeHalalas: {
    ar: 'رسوم التوصيل (هللة)',
    en: 'Delivery fee (halalas)',
  },
  complaintWindowHours: {
    ar: 'مهلة الشكوى (ساعات)',
    en: 'Complaint window (hours)',
  },
  cookingAssignLeadMinutes: {
    ar: 'مهلة إسناد الطبخ (دقائق)',
    en: 'Cooking assignment lead (minutes)',
  },
  closedDays: { ar: 'أيام الإغلاق', en: 'Closed days' },
  'support.phone': { ar: 'رقم الدعم', en: 'Support phone' },
  'support.whatsapp': { ar: 'واتساب الدعم', en: 'Support WhatsApp' },
  name: { ar: 'الاسم', en: 'Name' },
  nameAr: { ar: 'الاسم بالعربي', en: 'Arabic name' },
  nameEn: { ar: 'الاسم بالإنجليزي', en: 'English name' },
  permissions: { ar: 'الصلاحيات', en: 'Areas' },
  role: { ar: 'الدور', en: 'Role' },
  isActive: { ar: 'نشط', en: 'Active' },
  isHidden: { ar: 'مخفي', en: 'Hidden' },
  reason: { ar: 'السبب', en: 'Reason' },
  note: { ar: 'ملاحظة', en: 'Note' },
  reportNumber: { ar: 'رقم البلاغ', en: 'Report number' },
  version: { ar: 'النسخة', en: 'Version' },
  languages: { ar: 'اللغات المعدّلة', en: 'Languages changed' },
  moderation: { ar: 'طريقة المراجعة', en: 'Review mode' },
  visibilityHours: { ar: 'مدة الظهور (ساعات)', en: 'Shows for (hours)' },
  // Banners and pop-ups (cms)
  link: { ar: 'الرابط', en: 'Link' },
  startsAt: { ar: 'يبدأ في', en: 'Starts at' },
  endsAt: { ar: 'ينتهي في', en: 'Ends at' },
  imageArId: { ar: 'الصورة العربية', en: 'Arabic image' },
  imageEnId: { ar: 'الصورة الإنجليزية', en: 'English image' },
  phoneImageArId: { ar: 'صورة الجوال العربية', en: 'Arabic phone image' },
  phoneImageEnId: {
    ar: 'صورة الجوال الإنجليزية',
    en: 'English phone image',
  },
  imageId: { ar: 'الصورة', en: 'Image' },
  sortOrder: { ar: 'الترتيب', en: 'Order' },
  titleAr: { ar: 'العنوان بالعربي', en: 'Arabic title' },
  titleEn: { ar: 'العنوان بالإنجليزي', en: 'English title' },
  bodyAr: { ar: 'النص بالعربي', en: 'Arabic text' },
  bodyEn: { ar: 'النص بالإنجليزي', en: 'English text' },
  audience: { ar: 'الجمهور', en: 'Audience' },
  frequency: { ar: 'مرات الظهور', en: 'Frequency' },
  // Campaigns
  scheduledAt: { ar: 'موعد الإرسال', en: 'Send time' },
  // Complaints
  assignee: { ar: 'المسؤول', en: 'Assignee' },
  internalNote: { ar: 'الملاحظة الداخلية', en: 'Internal note' },
  priority: { ar: 'الأولوية', en: 'Priority' },
  replyToCustomer: { ar: 'الرد على العميل', en: 'Reply to the customer' },
  refundHalalas: { ar: 'المبلغ المسترد (هللة)', en: 'Refund (halalas)' },
  // Finance
  amountHalalas: { ar: 'المبلغ (هللة)', en: 'Amount (halalas)' },
  // Eid al-Adha season (adha.season.*)
  hijriYear: { ar: 'السنة الهجرية', en: 'Hijri year' },
  bookingOpensAt: { ar: 'بداية الحجز', en: 'Booking opens' },
  earlyBookingEndsAt: { ar: 'نهاية الحجز المبكر', en: 'Early booking ends' },
  lastBookingDate: { ar: 'آخر يوم للحجز', en: 'Last booking day' },
  eidDate: { ar: 'يوم العيد', en: 'Eid day' },
  cancelUntilHoursBefore: {
    ar: 'مهلة الإلغاء (ساعات قبل الموعد)',
    en: 'Cancel until (hours before)',
  },
  days: { ar: 'أيام الموسم وفتراتها', en: 'Season days and slots' },
  // Feed marketplace (feed.type.*, feed.settings.updated)
  code: { ar: 'الرمز', en: 'Code' },
  listingDays: { ar: 'مدة الإعلان (أيام)', en: 'Listing life (days)' },
  expiringSoonHours: {
    ar: 'تنبيه قرب الانتهاء (ساعات قبل)',
    en: 'Ending-soon alert (hours before)',
  },
  buyRequestDays: {
    ar: 'مدة طلب الشراء (أيام)',
    en: 'Buy request life (days)',
  },
  maxActiveListings: {
    ar: 'أقصى عدد للإعلانات',
    en: 'Most listings per seller',
  },
  // Feature flags (settings.features.updated)
  wallet: { ar: 'المحفظة', en: 'Wallet' },
  complaints: { ar: 'الشكاوى والإلغاء', en: 'Complaints & cancellation' },
  charity: { ar: 'سهم الخير', en: 'Sahm Al-Khair' },
  loyalty: { ar: 'الولاء والنقاط', en: 'Loyalty points' },
  campaigns: { ar: 'الحملات', en: 'Campaigns' },
  staffRoles: { ar: 'الموظفون والصلاحيات', en: 'Staff & roles' },
  vendorStories: { ar: 'قصص المتاجر', en: 'Store stories' },
  cancellation: { ar: 'إلغاء الطلب من العميل', en: 'Customer cancellation' },
  ratings: { ar: 'التقييمات', en: 'Ratings' },
  finance: { ar: 'المالية والأرباح', en: 'Finance and earnings' },
  content: { ar: 'المحتوى', en: 'Content' },
  occasions: { ar: 'المناسبات', en: 'Occasions' },
  kitchens: { ar: 'المطابخ والطبخ', en: 'Kitchens & cooking' },
  adha: { ar: 'الأضحى', en: 'Eid al-Adha' },
  feed: { ar: 'سوق الأعلاف', en: 'Feed marketplace' },
  chat: { ar: 'المحادثات', en: 'Chat' },
  visits: { ar: 'زيارات المزارع', en: 'Farm visits' },
  visitsEnabled: { ar: 'تفعيل الزيارات', en: 'Visits enabled' },
  visitFeeHalalas: { ar: 'رسوم الزيارة', en: 'Visit fee' },
  feeCreditAvailable: {
    ar: 'خصم الرسوم من سعر الذبيحة',
    en: 'Fee credit on the animal',
  },
  farm: { ar: 'موقع المزرعة', en: 'Farm location' },
};
