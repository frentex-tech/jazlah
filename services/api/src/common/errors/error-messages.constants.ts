import type { LocalizedText } from '../i18n/localized-text.type';
import { ErrorCode } from './error-code.enum';

/**
 * The message catalogue: the text a client sees for each error code.
 *
 * Arabic is written in simple Saudi dialect, the product's voice: everyday wording a
 * customer in Riyadh would use, polite and short. Not formal Arabic, not heavy slang, no
 * Egyptian or Levantine words. Say what happened and what to do next, in one sentence
 * where possible; no technical terms, no error jargon, no blame on the user; no full
 * stop at the end. For example «الرمز انتهى، اطلب رمز جديد», not «انتهت صلاحية رمز التحقق».
 * The backend owner reviews Arabic wording before release. English stays plain English.
 */
export const ERROR_MESSAGES: Readonly<Record<ErrorCode, LocalizedText>> = {
  [ErrorCode.SLAUGHTER_TIME_REQUIRED]: {
    ar: 'أدخل وقت الذبح قبل ما تبدأ تجهيز الطلب',
    en: 'Record the slaughter time before preparing a carcass order.',
  },
  [ErrorCode.SLAUGHTER_TIME_INVALID]: {
    ar: 'وقت الذبح غير صحيح، تأكد من الوقت وجرّب مرة ثانية',
    en: 'The slaughter time must be valid, not in the future, and supplied only when starting preparation.',
  },
  [ErrorCode.ORDER_SHIPMENT_REQUIRED]: {
    ar: 'الطلب يحتاج شحنة نشطة، أعد جدولة التوصيل لإنشاء شحنة بديلة',
    en: 'This delivery order needs an active shipment. Reschedule delivery to create a replacement before progressing the order.',
  },
  [ErrorCode.VALIDATION_FAILED]: {
    ar: 'فيه بيانات ناقصة أو غير صحيحة، راجعها وجرّب مرة ثانية',
    en: 'The request data is invalid.',
  },
  [ErrorCode.BAD_REQUEST]: {
    ar: 'ما قدرنا ننفّذ طلبك، جرّب مرة ثانية',
    en: 'The request could not be processed.',
  },
  [ErrorCode.METHOD_NOT_ALLOWED]: {
    ar: 'هذا الطلب غير متاح، حدّث التطبيق وجرّب مرة ثانية',
    en: 'This request method is not allowed for this route.',
  },
  [ErrorCode.PAYLOAD_TOO_LARGE]: {
    ar: 'حجم البيانات كبير، صغّرها وجرّب مرة ثانية',
    en: 'The request is too large.',
  },
  [ErrorCode.UNSUPPORTED_MEDIA_TYPE]: {
    ar: 'هذا النوع من البيانات ما نقبله، حدّث التطبيق وجرّب مرة ثانية',
    en: 'The request content type is not supported.',
  },
  [ErrorCode.NOT_FOUND]: {
    ar: 'ما لقينا اللي تدوّر عليه',
    en: 'The requested resource was not found.',
  },
  [ErrorCode.UNAUTHORIZED]: {
    ar: 'سجّل دخولك عشان تكمل',
    en: 'Authentication is required.',
  },
  [ErrorCode.FORBIDDEN]: {
    ar: 'هذا الإجراء غير متاح لحسابك',
    en: 'You do not have permission to perform this action.',
  },
  [ErrorCode.PERMISSION_DENIED]: {
    ar: 'ما عندك صلاحية لهالإجراء، كلّم مدير الحساب',
    en: 'Your account does not have the permission for this action.',
  },
  [ErrorCode.CONFLICT]: {
    ar: 'ما قدرنا ننفّذ طلبك لأن البيانات تغيّرت، حدّث الصفحة وجرّب مرة ثانية',
    en: 'The request conflicts with the current state of the resource.',
  },
  [ErrorCode.RATE_LIMITED]: {
    ar: 'حاولت كثير، انتظر شوي وجرّب بعدين',
    en: 'Too many requests. Please try again later.',
  },
  [ErrorCode.TRANSACTION_CONFLICT]: {
    ar: 'ما انحفظ طلبك لأن فيه طلب ثاني بنفس الوقت، جرّب مرة ثانية',
    en: 'The request clashed with another one made at the same time and nothing was saved. Please try again.',
  },
  [ErrorCode.SERVICE_UNAVAILABLE]: {
    ar: 'الخدمة متوقفة مؤقتًا، جرّب بعد شوي',
    en: 'The service is temporarily unavailable. Please try again shortly.',
  },
  [ErrorCode.INTERNAL_ERROR]: {
    ar: 'صار خطأ عندنا، جرّب بعد شوي',
    en: 'An unexpected error occurred. Please try again later.',
  },
  [ErrorCode.MEDIA_CONTENT_TYPE_NOT_ALLOWED]: {
    ar: 'نوع الملف هذا ما نقبله هنا، ارفع ملف بنوع ثاني',
    en: 'This file type is not allowed here.',
  },
  [ErrorCode.MEDIA_NOT_FOUND]: {
    ar: 'ما لقينا الملف',
    en: 'The file was not found.',
  },
  [ErrorCode.MEDIA_UPLOAD_EXPIRED]: {
    ar: 'انتهى وقت رفع الملف، ارفعه مرة ثانية',
    en: 'The upload was not confirmed in time. Please upload the file again.',
  },
  [ErrorCode.MEDIA_UPLOAD_REJECTED]: {
    ar: 'الملف ما يطابق الشروط المطلوبة، ارفع ملف ثاني',
    en: 'The uploaded file was rejected because it does not meet the requirements. Please upload another file.',
  },
  [ErrorCode.MEDIA_NOT_READY]: {
    ar: 'الملف للحين ما جهز، جرّب بعد شوي',
    en: 'The file is not ready yet.',
  },
  [ErrorCode.OTP_INVALID]: {
    ar: 'الرمز غير صحيح، تأكد منه وجرّب مرة ثانية',
    en: 'The verification code is incorrect.',
  },
  [ErrorCode.OTP_EXPIRED]: {
    ar: 'الرمز انتهى، اطلب رمز جديد',
    en: 'The verification code is no longer valid. Please request a new one.',
  },
  [ErrorCode.REFRESH_TOKEN_INVALID]: {
    ar: 'انتهت جلستك، سجّل دخولك من جديد',
    en: 'Your session has ended. Please sign in again.',
  },
  [ErrorCode.ACCESS_TOKEN_EXPIRED]: {
    ar: 'انتهت مدة الدخول، جرّب مرة ثانية',
    en: 'The access token has expired. Please refresh it.',
  },
  [ErrorCode.ACCOUNT_DISABLED]: {
    ar: 'حسابك موقوف، تواصل معنا عشان نساعدك',
    en: 'This account has been disabled.',
  },
  [ErrorCode.VENDOR_APPLICATION_ALREADY_PENDING]: {
    ar: 'عندك طلب انضمام تحت المراجعة، انتظر ردّنا عليه',
    en: 'You already have a vendor application under review.',
  },
  [ErrorCode.VENDOR_APPLICATION_NOT_PENDING]: {
    ar: 'هذا الطلب انراجع من قبل، حدّث الصفحة',
    en: 'This vendor application has already been reviewed.',
  },
  [ErrorCode.VENDOR_SUSPENDED]: {
    ar: 'متجرك موقوف حاليًا، تواصل معنا عشان نساعدك',
    en: 'This vendor account is suspended.',
  },
  [ErrorCode.VENDOR_ACCESS_ALREADY_HELD]: {
    ar: 'حسابك مرتبط بمتجر من قبل، ما تقدر تقدّم طلب متجر جديد',
    en: 'This account already works for a vendor.',
  },
  [ErrorCode.VENDOR_CR_EXISTS]: {
    ar: 'رقم السجل التجاري مسجّل لمتجر عندنا، تأكد من الرقم أو تواصل معنا',
    en: 'A store with this commercial registration number is already registered.',
  },
  [ErrorCode.PRODUCT_NOT_EDITABLE]: {
    ar: 'ما تقدر تعدّل المنتج وهو بهالحالة، حدّث الصفحة وشوف حالته',
    en: 'This product cannot be changed in its current state.',
  },
  [ErrorCode.PRODUCT_NOT_SUBMITTABLE]: {
    ar: 'المنتج ناقص: أضف صورة وحجم واحد على الأقل',
    en: 'Add at least one image and one size.',
  },
  [ErrorCode.PRODUCT_CHANGE_REQUEST_SUPERSEDED]: {
    ar: 'التاجر عدّل المنتج بعد هالطلب، حدّث الصفحة وراجع التعديل الجديد',
    en: 'The vendor has edited this product again since this request. Reload and review the newer request.',
  },
  [ErrorCode.ADDRESS_LIMIT_REACHED]: {
    ar: 'وصلت للحد الأعلى من العناوين، احذف عنوان عشان تضيف جديد',
    en: 'You have reached the maximum number of addresses. Delete one to add another.',
  },
  [ErrorCode.ADDRESS_IN_USE]: {
    ar: 'العنوان مرتبط بطلب مفتوح، تقدر تعدّله أو تحذفه بعد ما ينتهي الطلب',
    en: 'This address is used by an active order. You can change or delete it after the order is finished.',
  },
  [ErrorCode.ACCOUNT_HAS_STAFF_ACCESS]: {
    ar: 'حسابك عنده صلاحية تاجر أو مطبخ أو إدارة، تواصل معنا نشيلها قبل حذف الحساب',
    en: 'Your account has vendor, kitchen or admin access. Contact us to remove it before deleting your account.',
  },
  [ErrorCode.ACCOUNT_HAS_ACTIVE_ORDERS]: {
    ar: 'عندك طلب مفتوح، انتظر لين ينتهي قبل حذف الحساب',
    en: 'You have an active order. Wait until it is finished before deleting your account.',
  },
  [ErrorCode.RECENT_SIGN_IN_REQUIRED]: {
    ar: 'عشان نحمي حسابك، سجّل دخولك مرة ثانية وبعدها احذف الحساب',
    en: 'For your security, sign in again, then delete your account.',
  },
  [ErrorCode.INVALID_POLYGON]: {
    ar: 'حدود المنطقة غير صحيحة، تأكد إن الشكل مقفول وإن خطوطه ما تتقاطع',
    en: 'The zone boundary is not a valid shape. Make sure it is closed and its edges do not cross.',
  },
  [ErrorCode.NOT_IMPLEMENTED]: {
    ar: 'هالخدمة جاية قريب، جرّب بعدين',
    en: 'This is not available yet.',
  },
  [ErrorCode.CART_EMPTY]: {
    ar: 'السلة فاضية، أضف منتجات أول',
    en: 'Your cart is empty.',
  },
  [ErrorCode.CART_VENDOR_MISMATCH]: {
    ar: 'سلتك فيها منتجات من متجر ثاني، تبي تفضّيها وتبدأ من هالمتجر؟',
    en: 'Your cart has products from another store.',
  },
  [ErrorCode.PRODUCT_UNAVAILABLE]: {
    ar: 'هالمنتج غير متوفر الحين',
    en: 'This product is not available right now.',
  },
  [ErrorCode.SIZE_UNAVAILABLE]: {
    ar: 'هالحجم خلص، اختر حجم ثاني',
    en: 'This size is out of stock.',
  },
  [ErrorCode.OPTION_NOT_IN_PRODUCT]: {
    ar: 'أحد الخيارات ما عاد موجود، حدّث الصفحة واختر من جديد',
    en: 'One of the chosen options is not offered for this product.',
  },
  [ErrorCode.INCOMPATIBLE_CUTTING_PACKAGING]: {
    ar: 'هالتقطيع ما يمشي مع هالتغليف، غيّر واحد منهم',
    en: 'This cut cannot be packed this way.',
  },
  [ErrorCode.OPTION_REQUIRED]: {
    ar: 'اختر طريقة التقطيع',
    en: 'Choose a cut.',
  },
  [ErrorCode.PRICE_CHANGED]: {
    ar: 'تغيّر سعر بعض المنتجات في سلتك، راجعها قبل تكمل',
    en: 'Some prices in your cart have changed.',
  },
  [ErrorCode.ITEM_UNAVAILABLE]: {
    ar: 'فيه منتج في سلتك ما عاد متوفر، احذفه من السلة وكمّل',
    en: 'An item in your cart is no longer available.',
  },
  [ErrorCode.MIN_ORDER_NOT_MET]: {
    ar: 'طلبك أقل من الحد الأدنى، أضف منتجات وكمّل',
    en: 'Your order is below the minimum.',
  },
  [ErrorCode.COUPON_NOT_FOUND]: {
    ar: 'الكود غير صحيح، تأكد منه',
    en: 'This coupon code is not valid.',
  },
  [ErrorCode.COUPON_EXPIRED]: {
    ar: 'انتهت صلاحية الكود',
    en: 'This coupon has expired.',
  },
  [ErrorCode.COUPON_NOT_APPLICABLE]: {
    ar: 'الكود ما ينطبق على سلتك',
    en: 'This coupon does not apply to your cart.',
  },
  [ErrorCode.COUPON_MIN_ORDER]: {
    ar: 'الكود يحتاج طلب أكبر، زد سلتك وجرّب',
    en: 'Your cart is below this coupon’s minimum.',
  },
  [ErrorCode.COUPON_LIMIT_REACHED]: {
    ar: 'الكود وصل للحد المسموح من الاستخدام',
    en: 'This coupon has reached its limit.',
  },
  [ErrorCode.COUPON_CODE_TAKEN]: {
    ar: 'فيه كوبون بنفس الكود، اختر كود ثاني',
    en: 'A coupon with this code already exists.',
  },
  [ErrorCode.FULFILMENT_REQUIRED]: {
    ar: 'اختر التوصيل أو الاستلام والموعد أول',
    en: 'Choose delivery or pickup and a day first.',
  },
  [ErrorCode.FULFILMENT_NOT_SUPPORTED]: {
    ar: 'بعض المنتجات ما تدعم هالطريقة، اختر الطريقة الثانية',
    en: 'Some items do not support this option.',
  },
  [ErrorCode.ADDRESS_NOT_COVERED]: {
    ar: 'للأسف ما نوصّل لهالعنوان حاليًا',
    en: 'We do not deliver to this address yet.',
  },
  [ErrorCode.DAY_FULL]: {
    ar: 'هاليوم اكتمل، اختر يوم ثاني',
    en: 'This day is fully booked.',
  },
  [ErrorCode.DAY_NOT_AVAILABLE]: {
    ar: 'هاليوم غير متاح، اختر يوم ثاني',
    en: 'This day is not available.',
  },
  [ErrorCode.ORDERING_PAUSED]: {
    ar: 'الطلبات متوقفة مؤقتًا، جرّب بعدين',
    en: 'Ordering is paused for now.',
  },
  [ErrorCode.PROFILE_INCOMPLETE]: {
    ar: 'أضف اسمك في الملف الشخصي قبل تطلب',
    en: 'Add your name to your profile first.',
  },
  [ErrorCode.WALLET_INSUFFICIENT]: {
    ar: 'رصيد المحفظة ما يكفي',
    en: 'Your wallet balance is not enough.',
  },
  [ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE]: {
    ar: 'طريقة الدفع هذي غير متاحة لطلبك، اختر طريقة ثانية',
    en: 'This payment method is not available for your order.',
  },
  [ErrorCode.ORDER_NOT_PAYABLE]: {
    ar: 'ما تقدر تدفع لهالطلب الحين، حدّث الصفحة',
    en: 'This order cannot be paid now.',
  },
  [ErrorCode.PAYMENT_IN_PROGRESS]: {
    ar: 'فيه عملية دفع مفتوحة لهالطلب، كمّلها أو انتظر شوي',
    en: 'A payment for this order is still in progress.',
  },
  [ErrorCode.IDEMPOTENCY_KEY_REUSED]: {
    ar: 'فيه طلب سابق بنفس المحاولة وتفاصيله مختلفة، حدّث الصفحة وجرّب مرة ثانية',
    en: 'This request was already sent with different details. Please try again.',
  },
  [ErrorCode.ORDER_TRANSITION_NOT_ALLOWED]: {
    ar: 'ما ينفع تغيّر حالة الطلب لهالخطوة، حدّث الصفحة',
    en: 'This order cannot be moved to that status.',
  },
  [ErrorCode.STORY_ORDER_NOT_DELIVERED]: {
    ar: 'تقدر تنشر قصتك بعد ما يوصلك الطلب',
    en: 'You can post a story once your order has arrived.',
  },
  [ErrorCode.STORY_ALREADY_EXISTS]: {
    ar: 'نشرت قصة لهالطلب من قبل',
    en: 'You have already posted a story for this order.',
  },
  [ErrorCode.STORY_ALREADY_REVIEWED]: {
    ar: 'القصة تمت مراجعتها من قبل، حدّث الصفحة',
    en: 'This story has already been reviewed.',
  },
  [ErrorCode.STORY_NOT_PUBLISHED]: {
    ar: 'القصة مو منشورة، حدّث الصفحة',
    en: 'This story is not published.',
  },
  [ErrorCode.STORY_MEDIA_IN_USE]: {
    ar: 'هالملف مستخدم في قصة ثانية، ارفع ملف جديد',
    en: 'This file is already used by another story. Upload a new one.',
  },
  [ErrorCode.FEATURE_DISABLED]: {
    ar: 'هالخدمة غير متاحة حاليًا',
    en: 'This feature is not available right now.',
  },
  [ErrorCode.CHARITY_SHARES_UNAVAILABLE]: {
    ar: 'الأسهم المتبقية ما تكفي، حدّث الصفحة واختر من جديد',
    en: 'Not enough shares are left in this sacrifice.',
  },
  [ErrorCode.CHARITY_SACRIFICE_NOT_FULL]: {
    ar: 'ما تقدر توثّق الدفعة قبل ما تكتمل أسهمها',
    en: 'Only a full sacrifice can be marked executed.',
  },
  [ErrorCode.CHARITY_SACRIFICE_ALREADY_EXECUTED]: {
    ar: 'الدفعة منفّذة وموثّقة من قبل، حدّث الصفحة',
    en: 'This batch has already been executed and documented.',
  },
  [ErrorCode.POINTS_INSUFFICIENT]: {
    ar: 'رصيد النقاط ما يكفي',
    en: 'Your points balance is not enough.',
  },
  [ErrorCode.CANCEL_NOT_ALLOWED]: {
    ar: 'ما تقدر تلغي الطلب الحين لأن المتجر بدأ بتجهيزه، تواصل مع خدمة العملاء',
    en: 'This order can no longer be cancelled from the app. Please contact customer service.',
  },
  [ErrorCode.COMPLAINT_WINDOW_CLOSED]: {
    ar: 'انتهت مدة تقديم الشكوى لهالطلب، تواصل مع خدمة العملاء',
    en: 'The time to send a complaint about this order has passed.',
  },
  [ErrorCode.COMPLAINT_NOT_OPEN]: {
    ar: 'الشكوى تم إغلاقها من قبل، حدّث الصفحة',
    en: 'This complaint has already been closed.',
  },
  [ErrorCode.COMPLAINT_ALREADY_OPEN]: {
    ar: 'عندك شكوى مفتوحة على هالطلب، بنرد عليك قريب',
    en: 'You already have an open complaint about this order.',
  },
  [ErrorCode.COMPLAINT_ASSIGNEE_NOT_ALLOWED]: {
    ar: 'هذا الموظف لا يملك صلاحية الشكاوى',
    en: 'This staff member cannot handle complaints.',
  },
  [ErrorCode.REFUND_EXCEEDS_PAID]: {
    ar: 'مبلغ الاسترداد أكبر من المبلغ المتاح للاسترداد',
    en: 'The refund is more than what can still be refunded.',
  },
  [ErrorCode.PAYMENT_NOT_REFUNDABLE]: {
    ar: 'ما قدرنا نرجّع المبلغ للبطاقة، حوّله للمحفظة',
    en: 'The payment provider cannot refund this card payment.',
  },
  [ErrorCode.REFUND_NOT_REDIRECTABLE]: {
    ar: 'هالاسترداد ما ينفع يتحوّل للمحفظة، حدّث الصفحة وشيّك على حالته',
    en: 'Only a failed or overdue card refund can go to the wallet instead.',
  },
  [ErrorCode.ORDER_NOT_RETURNED]: {
    ar: 'الاسترداد متاح فقط للطلب المرتجع أو الملغي المتبقي له مبلغ. لغير ذلك استخدم «إلغاء واسترجاع» أو الشكوى.',
    en: 'Only a returned order, or a cancelled one with money still to refund, is refunded here; otherwise cancel with a refund or resolve a complaint.',
  },
  [ErrorCode.STAFF_ALREADY_EXISTS]: {
    ar: 'هالرقم مسجّل كموظف من قبل',
    en: 'This mobile number is already a staff member.',
  },
  [ErrorCode.STAFF_PHONE_IS_CUSTOMER]: {
    ar: 'هالرقم لعميل في التطبيق، استخدم رقم ثاني للموظف',
    en: 'This mobile number belongs to a customer. Use another number for the staff member.',
  },
  [ErrorCode.ACCOUNT_IS_STAFF]: {
    ar: 'الرقم مسجّل كموظف، استخدم رقم ثاني للطلب',
    en: 'This mobile number belongs to a staff member. Use another number to order.',
  },
  [ErrorCode.STAFF_SELF_CHANGE]: {
    ar: 'ما تقدر توقف حسابك بنفسك',
    en: 'You cannot deactivate your own account.',
  },
  [ErrorCode.STAFF_SELF_ROLE_CHANGE]: {
    ar: 'ما تقدر تغيّر دورك بنفسك',
    en: 'You cannot change your own role.',
  },
  [ErrorCode.ROLE_LOCKED]: {
    ar: 'ما تقدر تعدّل دور المالك أو تشيل آخر مالك',
    en: 'The owner role cannot be changed this way.',
  },
  [ErrorCode.ROLE_SELF_CHANGE]: {
    ar: 'ما تقدر تعدّل الدور اللي أنت عليه، اطلب من المالك',
    en: 'You cannot change the role you hold. Ask an owner.',
  },
  [ErrorCode.PERMISSION_NOT_HELD]: {
    ar: 'ما تقدر تعطي صلاحية ما هي عندك',
    en: 'You can only give access you have yourself.',
  },
  [ErrorCode.TARGET_ABOVE_YOU]: {
    ar: 'ما تقدر تعدّل على شخص أو دور عنده صلاحيات أكثر منك',
    en: 'You cannot change a person or role with more access than you.',
  },
  [ErrorCode.CAMPAIGN_NOT_CANCELLABLE]: {
    ar: 'الحملة لسه مسودة، ما فيه إرسال تلغيه',
    en: 'This campaign is a draft: there is no sending to cancel.',
  },
  [ErrorCode.CAMPAIGN_CANCELLED]: {
    ar: 'الحملة ملغاة',
    en: 'This campaign was cancelled.',
  },
  [ErrorCode.CAMPAIGN_ALREADY_SENT]: {
    ar: 'الحملة انرسلت، ما تقدر تغيّر فيها',
    en: 'This campaign has been sent and can no longer be changed.',
  },
  [ErrorCode.CAMPAIGN_NOT_EDITABLE]: {
    ar: 'الحملة مجدولة، ما تقدر تعدلها',
    en: 'This campaign is scheduled and can no longer be changed.',
  },
  [ErrorCode.POINTS_REDEMPTION_OUT_OF_RANGE]: {
    ar: 'عدد النقاط ما يناسب هالطلب، اختر عدد ضمن المسموح',
    en: 'You cannot redeem this many points on this order.',
  },
  [ErrorCode.RATING_ORDER_NOT_RECEIVED]: {
    ar: 'تقدر تقيّم الطلب بعد ما يوصلك',
    en: 'You can rate your order once it has arrived.',
  },
  [ErrorCode.RATING_ALREADY_EXISTS]: {
    ar: 'قيّمت هالطلب من قبل',
    en: 'You have already rated this order.',
  },
  [ErrorCode.PAYOUT_NOT_PAYABLE]: {
    ar: 'هالدفعة ما يمديها تتسجّل كمحوّلة، حدّث الصفحة وشيّك على حالتها',
    en: 'This payout cannot be marked paid: it is already paid, on hold, or no longer covered by the balance.',
  },
  [ErrorCode.ORDER_NOT_RESCHEDULABLE]: {
    ar: 'تغيير موعد التوصيل متاح بس لطلب توصيل جاهز أو تعثّر توصيله، حدّث الصفحة وشيّك على حالته',
    en: 'Only a delivery order that is ready, or whose delivery failed, can be rescheduled.',
  },
  [ErrorCode.RESCHEDULE_SAME_DAY]: {
    ar: 'الطلب أصلاً على هاليوم، اختر يوم ثاني',
    en: 'The order is already on that day. Choose another day.',
  },
  [ErrorCode.KITCHEN_NAME_TAKEN]: {
    ar: 'فيه مطبخ ثاني بنفس الاسم، اختر اسم ثاني',
    en: 'Another kitchen already has this name.',
  },
  [ErrorCode.DISH_NAME_TAKEN]: {
    ar: 'فيه طبق ثاني بنفس الاسم، اختر اسم ثاني',
    en: 'Another dish already has this name.',
  },
  [ErrorCode.KITCHEN_ACCESS_ALREADY_HELD]: {
    ar: 'هذا الرقم مرتبط بمطبخ ثاني، أوقفه هناك أول',
    en: 'This phone already works for another kitchen.',
  },
  [ErrorCode.COOKING_CART_ISOLATED]: {
    ar: 'الأطباق المطبوخة لازم تكون في سلة لحالها، فرّغ السلة عشان تكمل',
    en: 'Cooked dishes need their own cart. Empty your cart to continue.',
  },
  [ErrorCode.COOKING_PLATFORM_ONLY]: {
    ar: 'الطبخ متاح لمنتجات جزلة بس',
    en: 'Cooking is only available on Jazlah’s own products.',
  },
  [ErrorCode.OCCASION_ACTION_NOT_ALLOWED]: {
    ar: 'ما يمديك تسوي هالخطوة على الطلب الحين، حدّث الصفحة وشيّك على حالته',
    en: 'This action is not available for the occasion request now. Reload it.',
  },
  [ErrorCode.OCCASION_QUOTE_EXPIRED]: {
    ar: 'عرض السعر انتهى، تقدر تطلب عرض جديد',
    en: 'The quote has expired. You can ask for a new one.',
  },
  [ErrorCode.QUOTE_NOT_ALLOWED]: {
    ar: 'هالطلب ما يحتاج تسعير الحين، حدّث الصفحة وشيّك على حالته',
    en: 'This request cannot be quoted in its status now. Reload it.',
  },
  [ErrorCode.OCCASION_PRODUCT_NOT_OFFERED]: {
    ar: 'هالمنتج غير متاح للمناسبات، اختر منتج ثاني',
    en: 'This product is not offered for occasions. Choose another one.',
  },
  [ErrorCode.COOK_OPTION_INVALID]: {
    ar: 'خيار الطبخ هذا غير متاح لهالمنتج، اختر خيار ثاني',
    en: 'This cooking option is not available for this product. Choose another one.',
  },
  [ErrorCode.OCCASION_BALANCE_UNPAID]: {
    ar: 'باقي مبلغ طلب المناسبة ما وصل، نبدأ التجهيز أول ما يكتمل الدفع',
    en: 'The occasion balance is not paid yet. Preparing can start once it is paid.',
  },
  [ErrorCode.OCCASION_COOKING_MIXED]: {
    ar: 'الطبخ يكون لكل الذبايح أو بدون طبخ لكلها، عدّل طلبك',
    en: 'Cook every animal in the request or none of them. Change your request.',
  },
  [ErrorCode.ADHA_SLOT_HAS_BOOKINGS]: {
    ar: 'هالفترة فيها حجوزات، ما تقدر تحذفها',
    en: 'This slot has bookings and cannot be removed.',
  },
  [ErrorCode.ADHA_CAPACITY_BELOW_BOOKED]: {
    ar: 'السعة أقل من المحجوز في هالفترة، ارفع السعة وجرّب مرة ثانية',
    en: 'The capacity is below what is already booked in this slot.',
  },
  [ErrorCode.ADHA_SEASON_EMPTIED]: {
    ar: 'الموسم مفعّل ولازم يكون فيه يوم واحد على الأقل، أوقف الموسم أول',
    en: 'An active season needs at least one day. Deactivate it first.',
  },
  [ErrorCode.ADHA_SEASON_NO_DAYS]: {
    ar: 'أضف أيام الموسم وفتراتها قبل ما تفعّله',
    en: 'Add the season days and their slots before activating it.',
  },
  [ErrorCode.ADHA_SEASON_ENDED]: {
    ar: 'أيام الموسم انتهت، عدّل التواريخ قبل ما تفعّله',
    en: 'The season days have passed. Update the dates before activating it.',
  },
  [ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED]: {
    ar: 'ما يمديك تسوي هالخطوة على الطلب الحين، حدّث الصفحة وشيّك على حالته',
    en: 'This step is not available for the cooking job now. Reload it.',
  },
  [ErrorCode.KITCHEN_FULL]: {
    ar: 'المطبخ ما عنده مكان لهاليوم، اختر مطبخ ثاني',
    en: 'The kitchen has no capacity left on that day. Choose another kitchen.',
  },
  [ErrorCode.KITCHEN_PAUSED]: {
    ar: 'المطبخ موقوف الحين، اختر مطبخ ثاني',
    en: 'The kitchen is paused. Choose another kitchen.',
  },
  [ErrorCode.KITCHEN_ZONE_NOT_SERVED]: {
    ar: 'المطبخ ما يخدم منطقة العميل، اختر مطبخ ثاني',
    en: 'The kitchen does not serve this delivery zone. Choose another kitchen.',
  },
  [ErrorCode.KITCHEN_DISH_NOT_COOKED]: {
    ar: 'المطبخ ما يطبخ كل أطباق الطلب، اختر مطبخ ثاني',
    en: 'The kitchen does not cook every dish of this order. Choose another kitchen.',
  },
  [ErrorCode.ORDER_READY_BY_KITCHEN]: {
    ar: 'هالطلب يجهّزه المطبخ، وهو اللي يحوّله لجاهز',
    en: 'A cooking order is marked ready by its kitchen.',
  },
  [ErrorCode.ADHA_CANCEL_WINDOW_CLOSED]: {
    ar: 'انتهت مدة إلغاء الأضحية، تواصل مع خدمة العملاء',
    en: 'The time to cancel this Adha order has passed. Please contact customer service.',
  },
  [ErrorCode.ADHA_CART_ISOLATED]: {
    ar: 'الأضحية لازم تكون في سلة لحالها، فرّغ السلة عشان تكمل',
    en: 'An Adha order needs its own cart. Empty your cart to continue.',
  },
  [ErrorCode.ADHA_SLOT_REQUIRED]: {
    ar: 'الوقت المختار ما يناسب هالطلب، اختر وقتًا من أوقات الأضحية المتاحة',
    en: "This time doesn't fit this order. Choose one of the available Adha times.",
  },
  [ErrorCode.ADHA_CUT_NOT_ALLOWED]: {
    ar: 'هالتقطيع غير متاح في هاليوم، اختر تقطيع ثاني أو يوم ثاني',
    en: 'This cut is not available on this day. Choose another cut or day.',
  },
  [ErrorCode.ADHA_COOKING_NOT_ALLOWED]: {
    ar: 'الطبخ غير متاح في هاليوم، اختر يوم ثاني أو شيل الطبخ',
    en: 'Cooking is not available on this day. Choose another day or remove the cooking.',
  },
  [ErrorCode.FEED_BANNED]: {
    ar: 'تم إيقافك من سوق الأعلاف',
    en: "You've been suspended from the feed marketplace.",
  },
  [ErrorCode.REPORT_OWN_CONTENT]: {
    ar: 'ما تقدر تبلّغ عن إعلانك',
    en: "You can't report your own post.",
  },
  [ErrorCode.REPORT_ACTION_NOT_ALLOWED]: {
    ar: 'هذا الإجراء غير متاح لهذا البلاغ',
    en: "This action isn't available for this report.",
  },
  [ErrorCode.SELLER_APPLICATION_NOT_PENDING]: {
    ar: 'تمت مراجعة الطلب مسبقًا',
    en: 'This application was already decided.',
  },
  [ErrorCode.LISTING_ACTION_NOT_ALLOWED]: {
    ar: 'هذا الإجراء غير متاح لهذا الإعلان',
    en: "This action isn't available for this post.",
  },
  [ErrorCode.FEED_BAN_UNCHANGED]: {
    ar: 'حالة الإيقاف لم تتغير',
    en: 'The suspension is already in that state.',
  },
  [ErrorCode.FEED_SELLER_REQUIRED]: {
    ar: 'هالخطوة للبائعين المعتمدين بس، قدّم طلب تسجيل كبائع أول',
    en: 'Only approved feed sellers can do this. Apply as a seller first.',
  },
  [ErrorCode.FEED_ALREADY_SELLER]: {
    ar: 'أنت بائع معتمد من قبل',
    en: 'You are already an approved seller.',
  },
  [ErrorCode.FEED_TYPE_HIDDEN]: {
    ar: 'نوع العلف هذا غير متاح الحين، اختر نوع ثاني',
    en: 'This feed type is not available now. Choose another one.',
  },
  [ErrorCode.FEED_TYPE_CODE_TAKEN]: {
    ar: 'فيه نوع علف بنفس الرمز، اختر رمز ثاني',
    en: 'A feed type with this code already exists.',
  },
  [ErrorCode.FEED_LISTING_NOT_FOUND]: {
    ar: 'الإعلان غير متاح',
    en: 'This listing is not available.',
  },
  [ErrorCode.FEED_LISTING_ACTION_NOT_ALLOWED]: {
    ar: 'ما يمديك تسوي هالخطوة على الإعلان الحين، حدّث الصفحة',
    en: 'This action is not available for the listing now. Reload it.',
  },
  [ErrorCode.FEED_LISTING_NOT_AVAILABLE]: {
    ar: 'الإعلان غير متاح الحين، ما يمديك تبدأ محادثة جديدة عليه',
    en: 'This listing is not live now, so you can’t start a new chat on it.',
  },
  [ErrorCode.FEED_LISTING_LIMIT]: {
    ar: 'وصلت الحد الأعلى للإعلانات، احذف أو أنهِ إعلان عشان تضيف جديد',
    en: 'You have reached the most listings allowed. Delete one to add another.',
  },
  [ErrorCode.FEED_BUY_REQUEST_NOT_FOUND]: {
    ar: 'طلب الشراء غير متاح',
    en: 'This buy request is not available.',
  },
  [ErrorCode.FEED_BUY_REQUEST_ACTION_NOT_ALLOWED]: {
    ar: 'ما يمديك تسوي هالخطوة على الطلب الحين، حدّث الصفحة',
    en: 'This action is not available for the request now. Reload it.',
  },
  [ErrorCode.FEED_BUY_REQUEST_CLOSED]: {
    ar: 'طلب الشراء انتهى أو انقفل، ما يستقبل ردود',
    en: 'This buy request is closed and takes no replies.',
  },
  [ErrorCode.FEED_BUY_REQUEST_LIMIT]: {
    ar: 'عندك الحد الأعلى من طلبات الشراء المفتوحة، اقفل واحد أول',
    en: 'You have the most open buy requests allowed. Close one first.',
  },
  [ErrorCode.USER_BLOCKED]: {
    ar: 'لا يمكنك مراسلة هذا المستخدم',
    en: "You can't message this user.",
  },
  [ErrorCode.CONVERSATION_SELF]: {
    ar: 'لا يمكنك محادثة نفسك',
    en: "You can't start a chat with yourself.",
  },
  [ErrorCode.CONVERSATION_READ_ONLY]: {
    ar: 'هذه المحادثة للقراءة فقط',
    en: 'This chat is read-only.',
  },
  [ErrorCode.SLOT_FULL]: {
    ar: 'الموعد اكتمل، اختر موعدًا آخر',
    en: 'This slot is full. Pick another one.',
  },
  [ErrorCode.VISIT_SLOT_NOT_AVAILABLE]: {
    ar: 'هذا الموعد غير متاح للحجز',
    en: "This visit slot isn't available.",
  },
  [ErrorCode.VISIT_VISITORS_LIMIT]: {
    ar: 'عدد الزوار أكثر من المسموح في الحجز الواحد',
    en: 'Too many visitors for one booking.',
  },
  [ErrorCode.VISIT_ALREADY_BOOKED]: {
    ar: 'عندك حجز في نفس الموعد',
    en: 'You already have a booking at this time.',
  },
  [ErrorCode.VISIT_ACTION_NOT_ALLOWED]: {
    ar: 'لا يمكن تنفيذ هذا الإجراء على الحجز الآن',
    en: "This action isn't allowed on the booking now.",
  },
  [ErrorCode.VISITS_NOT_ENABLED]: {
    ar: 'الزيارات غير مفعّلة لمتجرك',
    en: "Visits aren't enabled for your store.",
  },
  [ErrorCode.ANIMAL_STATUS_CONFLICT]: {
    ar: 'ما تقدر تسوي هذا الحين، حالة الحيوان تغيّرت. حدّث الصفحة.',
    en: "You can't do this now; the animal's status changed. Refresh.",
  },
  [ErrorCode.ANIMAL_DEPOSIT_EXPIRED]: {
    ar: 'انتهت مهلة دفع العربون.',
    en: 'The deposit time has run out.',
  },
  [ErrorCode.ANIMAL_DEPOSIT_TOO_HIGH]: {
    ar: 'العربون لازم يكون أقل من السعر المتفق عليه أو يساويه.',
    en: "The deposit can't be more than the agreed price.",
  },
  [ErrorCode.ANIMAL_TAG_TAKEN]: {
    ar: 'رقم الأذن مستخدم لحيوان ثاني.',
    en: 'This tag number is already used for another animal.',
  },
  [ErrorCode.ANIMAL_NOT_LINKABLE]: {
    ar: 'ما تقدر تربط هذا الحيوان بهذا الطلب.',
    en: "This animal can't be linked to that request.",
  },
  [ErrorCode.ANIMAL_OCCASION_COOKED]: {
    ar: 'ما ينفع تربط الحيوان بطلب طبخ.',
    en: "You can't link the animal to a cooked request.",
  },
  [ErrorCode.OCCASION_QUOTE_ANIMAL_MISSING]: {
    ar: 'العرض لازم يشمل الحيوان المرتبط بالطلب.',
    en: 'The quote must include the animal linked to the request.',
  },
  [ErrorCode.OCCASION_QUOTE_COVERED_BY_ANIMAL]: {
    ar: 'مبلغ العرض ما يزيد عن المدفوع مسبقًا للحيوان، أضف باقي بنود المناسبة.',
    en: "The quote doesn't exceed what the animal already paid. Add the occasion's other items.",
  },
};
