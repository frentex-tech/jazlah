import type { NotificationKind } from '../domain/notification-kind.type';
import type { NotificationCopy } from '../domain/notification-copy.type';
import type { NotificationVariant } from '../domain/notification-variant.type';
/** Version 1. Saudi Arabic; lead review required before release. */
export const AR_TEMPLATES = {
  confirmed: { title: 'تأكد طلبك', body: 'طلبك تأكد، وبنجهزه لك في الموعد.' },
  preparing: {
    title: 'نجهز طلبك',
    body: 'بدأ تجهيز طلبك، وبنعلمك أول ما يجهز.',
  },
  ready: { title: 'طلبك جاهز', body: 'خلص تجهيز طلبك وصار جاهز.' },
  picked_up: {
    title: 'المندوب استلم طلبك',
    body: 'المندوب استلم طلبك من المتجر.',
  },
  collected: { title: 'استلمت طلبك', body: 'تم استلام طلبك، بالعافية عليك.' },
  out_for_delivery: {
    title: 'طلبك في الطريق',
    body: 'المندوب في الطريق لك، خلك قريب من جوالك.',
  },
  delivered: { title: 'وصلك طلبك', body: 'تم توصيل طلبك، بالعافية عليك.' },
  delivery_failed: {
    title: 'ما قدرنا نوصل طلبك',
    body: 'ما تم توصيل طلبك، تواصل معنا عشان نساعدك.',
  },
  returned: {
    title: 'رجع طلبك',
    body: 'رجع طلبك للمتجر، تواصل معنا إذا تحتاج مساعدة.',
  },
  cancelled: {
    title: 'انلغى طلبك',
    body: 'تم إلغاء طلبك، تقدر تشوف التفاصيل في التطبيق.',
  },
  payment_expired: {
    title: 'انتهى وقت الدفع',
    body: 'انلغى طلبك لأن وقت الدفع انتهى، تقدر تطلب من جديد.',
  },
  refund_completed: {
    title: 'تم استرجاع المبلغ',
    body: 'تم استرجاع مبلغ طلبك، وقت ظهوره يعتمد على جهة الدفع.',
  },
  charity_executed: {
    title: 'تم تنفيذ سهم الخير',
    body: 'تم ذبح الذبيحة اللي ساهمت فيها، افتحها وشوف التوثيق.',
  },
  complaint_resolved: {
    title: 'رد على شكواك',
    body: 'راجعنا شكواك وحلّيناها، تقدر تشوف الرد في التطبيق.',
  },
  complaint_rejected: {
    title: 'رد على شكواك',
    body: 'راجعنا شكواك، تقدر تشوف الرد في التطبيق.',
  },
  rating_request: {
    title: 'كيف كان طلبك؟',
    body: 'قيّم طلبك والمتجر، رأيك يهمنا ويساعد غيرك يختار.',
  },
  courier_assigned: {
    title: 'تم تعيين مندوب',
    body: 'تم تعيين المندوب {courierName} لطلبك',
  },
  delivery_rescheduled: {
    title: 'تغيّر موعد التوصيل',
    body: 'تغيّر موعد توصيل طلبك إلى {date}',
  },
  occasion_quoted: {
    title: 'عرض السعر جاهز',
    body: 'عرض سعر طلبك {number} جاهز، راجعه قبل {expiresAt}',
  },
  occasion_rejected: {
    title: 'نعتذر عن طلب المناسبة',
    body: 'اعتذرنا عن طلب المناسبة {number}: {reason}',
  },
  occasion_expired: {
    title: 'انتهى عرض السعر',
    body: 'انتهت صلاحية عرض {number}، تقدر تطلب عرض جديد',
  },
  occasion_balance_due: {
    title: 'باقي مبلغ طلبك',
    body: 'باقي مبلغ طلب {number} مستحق قبل {dueAt}',
  },
  occasion_balance_overdue: {
    title: 'ما وصلنا باقي المبلغ',
    body: 'ما وصلنا باقي مبلغ {number}، ادفعه عشان نجهّز طلبك',
  },
  occasion_reminder_d3: {
    title: 'مناسبتك قربت',
    body: 'باقي 3 أيام على مناسبتك، طلبك {number} في الموعد',
  },
  occasion_reminder_d1: {
    title: 'مناسبتك بكرة',
    body: 'مناسبتك بكرة، نوصل بين {windowStart} و{windowEnd}',
  },
  feed_listing_expiring: {
    title: 'إعلانك قارب على الانتهاء',
    body: '«{title}» ينتهي {expiresAt}، جدّده ليبقى ظاهرًا',
  },
  feed_listing_expired: {
    title: 'انتهى إعلانك',
    body: '«{title}» لم يعد ظاهرًا، تقدر تجدّده من إعلاناتي',
  },
  feed_buy_request_responded: {
    title: 'رد جديد على طلبك',
    body: 'بائع رد على طلبك «{titleAr}»، افتح المحادثة',
  },
  feed_seller_approved: {
    title: 'تم قبولك كبائع',
    body: 'تمت الموافقة على طلبك كبائع، تقدر تنشر إعلاناتك الآن',
  },
  feed_seller_rejected: {
    title: 'طلب البائع',
    body: 'تعذّر قبول طلبك كبائع، افتح الطلب لمعرفة السبب',
  },
  feed_listing_removed: {
    title: 'تم حذف إعلان',
    body: 'تم حذف إعلانك «{title}»، افتحه لمعرفة السبب',
  },
  feed_listing_restored: {
    title: 'رجع إعلانك',
    body: 'رجع إعلانك «{title}» للظهور',
  },
  feed_warning: {
    title: 'تنبيه',
    body: 'وصلنا بلاغ عن نشاطك في سوق الأعلاف، نرجو الالتزام بشروط الاستخدام',
  },
  feed_banned: {
    title: 'تم إيقافك',
    body: 'تم إيقافك من سوق الأعلاف: {reason}',
  },
  feed_unbanned: {
    title: 'تم رفع الإيقاف',
    body: 'تم رفع الإيقاف، تقدر تستخدم سوق الأعلاف من جديد',
  },
  animal_registered: {
    title: 'تم تسجيل حيوانك',
    body: 'سجّل لك {vendor} حيوانك ({tag}). ادفع العربون خلال {hours} عشان نثبت الحجز.',
  },
  animal_deposit_due_soon: {
    title: 'مهلة العربون قربت تخلص',
    body: 'باقي {hours} على مهلة عربون الحيوان ({tag}). ادفعه عشان ما ينلغي الحجز.',
  },
  animal_deposit_paid: {
    title: 'وصلنا العربون',
    body: 'وصلنا عربون الحيوان ({tag}). تقدر الحين تحدد موعد الذبح.',
  },
  animal_deposit_expired: {
    title: 'انتهت مهلة العربون',
    body: 'انتهت مهلة دفع عربون الحيوان ({tag}) وتم إلغاء الحجز.',
  },
  animal_cancelled_by_vendor: {
    title: 'تم إلغاء حجز الحيوان',
    body: 'ألغى {vendor} حجز الحيوان ({tag}).',
  },
  animal_cancelled_by_customer: {
    title: 'العميل ألغى الحجز',
    body: 'ألغى العميل حجز الحيوان ({tag}).',
  },
  visit_booked: {
    title: 'تم تأكيد زيارتك',
    body: 'زيارتك لـ{vendorName} يوم {date} الساعة {time}',
  },
  visit_reminder_24h: {
    title: 'تذكير بزيارتك',
    body: 'زيارتك لـ{vendorName} يوم {date} الساعة {time}',
  },
  visit_reminder_2h: {
    title: 'زيارتك بعد ساعتين',
    body: 'موعدك في {vendorName} الساعة {time}، والاتجاهات في تفاصيل الحجز',
  },
  visit_cancelled_by_vendor: {
    title: 'ألغى البائع زيارتك',
    body: 'ألغى {vendorName} زيارتك يوم {date}{refundNote}',
  },
} as const satisfies Record<NotificationKind, NotificationCopy>;

/** The other copy of a kind, picked by the event's `variant` (animals.md §7). */
export const AR_VARIANTS: Readonly<
  Partial<
    Record<
      NotificationKind,
      Partial<Record<NotificationVariant, NotificationCopy>>
    >
  >
> = {
  animal_registered: {
    no_deposit: {
      title: 'تم تسجيل حيوانك',
      body: 'سجّل لك {vendor} حيوانك ({tag}). تقدر الحين تحدد موعد الذبح.',
    },
  },
  animal_cancelled_by_vendor: {
    refund: {
      title: 'تم إلغاء حجز الحيوان',
      body: 'ألغى {vendor} حجز الحيوان ({tag}). بيرجع لك العربون كامل.',
    },
  },
};
