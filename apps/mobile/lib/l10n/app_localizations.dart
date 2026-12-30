import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_ar.dart';
import 'app_localizations_en.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale) : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate = _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates = <LocalizationsDelegate<dynamic>>[
    delegate,
    GlobalMaterialLocalizations.delegate,
    GlobalCupertinoLocalizations.delegate,
    GlobalWidgetsLocalizations.delegate,
  ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[Locale('ar'), Locale('en')];

  /// No description provided for @appName.
  ///
  /// In ar, this message translates to:
  /// **'جزلة'**
  String get appName;

  /// No description provided for @languageName.
  ///
  /// In ar, this message translates to:
  /// **'العربية'**
  String get languageName;

  /// No description provided for @otherLanguageCode.
  ///
  /// In ar, this message translates to:
  /// **'EN'**
  String get otherLanguageCode;

  /// No description provided for @otherLanguageName.
  ///
  /// In ar, this message translates to:
  /// **'English'**
  String get otherLanguageName;

  /// No description provided for @errorGeneric.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ غير متوقع. حاول مرة أخرى.'**
  String get errorGeneric;

  /// No description provided for @errorNetwork.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر الاتصال. تحقق من الإنترنت وحاول مرة أخرى.'**
  String get errorNetwork;

  /// No description provided for @retry.
  ///
  /// In ar, this message translates to:
  /// **'إعادة المحاولة'**
  String get retry;

  /// No description provided for @galleryTitle.
  ///
  /// In ar, this message translates to:
  /// **'معرض المكوّنات'**
  String get galleryTitle;

  /// No description provided for @galleryLangAr.
  ///
  /// In ar, this message translates to:
  /// **'العربية'**
  String get galleryLangAr;

  /// No description provided for @galleryLangEn.
  ///
  /// In ar, this message translates to:
  /// **'English'**
  String get galleryLangEn;

  /// No description provided for @galleryInteractiveNote.
  ///
  /// In ar, this message translates to:
  /// **'حالات الضغط والتركيز تظهر عند التفاعل'**
  String get galleryInteractiveNote;

  /// No description provided for @galleryButtons.
  ///
  /// In ar, this message translates to:
  /// **'الأزرار'**
  String get galleryButtons;

  /// No description provided for @galleryInputs.
  ///
  /// In ar, this message translates to:
  /// **'حقول الإدخال'**
  String get galleryInputs;

  /// No description provided for @galleryPhone.
  ///
  /// In ar, this message translates to:
  /// **'حقل رقم الجوال'**
  String get galleryPhone;

  /// No description provided for @galleryOtp.
  ///
  /// In ar, this message translates to:
  /// **'رمز التحقق'**
  String get galleryOtp;

  /// No description provided for @galleryChips.
  ///
  /// In ar, this message translates to:
  /// **'الرقائق'**
  String get galleryChips;

  /// No description provided for @galleryChoices.
  ///
  /// In ar, this message translates to:
  /// **'مربع الاختيار والراديو والمفتاح'**
  String get galleryChoices;

  /// No description provided for @galleryBadges.
  ///
  /// In ar, this message translates to:
  /// **'الشارات'**
  String get galleryBadges;

  /// No description provided for @galleryCards.
  ///
  /// In ar, this message translates to:
  /// **'البطاقات'**
  String get galleryCards;

  /// No description provided for @galleryProductCards.
  ///
  /// In ar, this message translates to:
  /// **'بطاقات المنتجات'**
  String get galleryProductCards;

  /// No description provided for @galleryHeaders.
  ///
  /// In ar, this message translates to:
  /// **'رأس الصفحة'**
  String get galleryHeaders;

  /// No description provided for @galleryTabBar.
  ///
  /// In ar, this message translates to:
  /// **'شريط التبويب'**
  String get galleryTabBar;

  /// No description provided for @gallerySearch.
  ///
  /// In ar, this message translates to:
  /// **'شريط البحث'**
  String get gallerySearch;

  /// No description provided for @galleryMapPins.
  ///
  /// In ar, this message translates to:
  /// **'دبابيس الخريطة'**
  String get galleryMapPins;

  /// No description provided for @galleryTimeline.
  ///
  /// In ar, this message translates to:
  /// **'مراحل الطلب'**
  String get galleryTimeline;

  /// No description provided for @galleryStates.
  ///
  /// In ar, this message translates to:
  /// **'حالات الشاشة'**
  String get galleryStates;

  /// No description provided for @gallerySkeleton.
  ///
  /// In ar, this message translates to:
  /// **'هيكل التحميل'**
  String get gallerySkeleton;

  /// No description provided for @galleryOverlays.
  ///
  /// In ar, this message translates to:
  /// **'النوافذ والتنبيهات'**
  String get galleryOverlays;

  /// No description provided for @galleryOrderNow.
  ///
  /// In ar, this message translates to:
  /// **'اطلب الآن'**
  String get galleryOrderNow;

  /// No description provided for @galleryFullName.
  ///
  /// In ar, this message translates to:
  /// **'الاسم الكامل'**
  String get galleryFullName;

  /// No description provided for @galleryTypeHere.
  ///
  /// In ar, this message translates to:
  /// **'اكتب هنا'**
  String get galleryTypeHere;

  /// No description provided for @galleryHelper.
  ///
  /// In ar, this message translates to:
  /// **'نص مساعد'**
  String get galleryHelper;

  /// No description provided for @galleryNameValue.
  ///
  /// In ar, this message translates to:
  /// **'عبدالرحمن محمد'**
  String get galleryNameValue;

  /// No description provided for @galleryRequired.
  ///
  /// In ar, this message translates to:
  /// **'هذا الحقل مطلوب'**
  String get galleryRequired;

  /// No description provided for @galleryPhoneLabel.
  ///
  /// In ar, this message translates to:
  /// **'رقم الجوال'**
  String get galleryPhoneLabel;

  /// No description provided for @galleryPhoneHint.
  ///
  /// In ar, this message translates to:
  /// **'سنرسل لك رمز التحقق'**
  String get galleryPhoneHint;

  /// No description provided for @galleryPhoneError.
  ///
  /// In ar, this message translates to:
  /// **'رقم الجوال غير مكتمل'**
  String get galleryPhoneError;

  /// No description provided for @galleryOtpError.
  ///
  /// In ar, this message translates to:
  /// **'الرمز غير صحيح، حاول مرة أخرى'**
  String get galleryOtpError;

  /// No description provided for @galleryChipLabel.
  ///
  /// In ar, this message translates to:
  /// **'خروف نعيمي'**
  String get galleryChipLabel;

  /// No description provided for @galleryGiftWrap.
  ///
  /// In ar, this message translates to:
  /// **'إضافة تغليف هدية'**
  String get galleryGiftWrap;

  /// No description provided for @galleryBadgeNew.
  ///
  /// In ar, this message translates to:
  /// **'جديد'**
  String get galleryBadgeNew;

  /// No description provided for @galleryBadgeReview.
  ///
  /// In ar, this message translates to:
  /// **'قيد المراجعة'**
  String get galleryBadgeReview;

  /// No description provided for @galleryBadgePreparing.
  ///
  /// In ar, this message translates to:
  /// **'قيد التجهيز'**
  String get galleryBadgePreparing;

  /// No description provided for @galleryBadgeDelivered.
  ///
  /// In ar, this message translates to:
  /// **'تم التسليم'**
  String get galleryBadgeDelivered;

  /// No description provided for @galleryBadgeCancelled.
  ///
  /// In ar, this message translates to:
  /// **'ملغي'**
  String get galleryBadgeCancelled;

  /// No description provided for @galleryBadgeToday.
  ///
  /// In ar, this message translates to:
  /// **'ذُبح اليوم'**
  String get galleryBadgeToday;

  /// No description provided for @galleryCardTitle.
  ///
  /// In ar, this message translates to:
  /// **'عنوان البطاقة'**
  String get galleryCardTitle;

  /// No description provided for @galleryCardBody.
  ///
  /// In ar, this message translates to:
  /// **'نص توضيحي قصير يصف محتوى البطاقة.'**
  String get galleryCardBody;

  /// No description provided for @galleryVendor.
  ///
  /// In ar, this message translates to:
  /// **'مجازر الفلاح'**
  String get galleryVendor;

  /// No description provided for @galleryProduct.
  ///
  /// In ar, this message translates to:
  /// **'ريب آي بقري طازج'**
  String get galleryProduct;

  /// No description provided for @galleryProductMeta.
  ///
  /// In ar, this message translates to:
  /// **'500 جم · تقطيع شرائح'**
  String get galleryProductMeta;

  /// No description provided for @galleryCurrency.
  ///
  /// In ar, this message translates to:
  /// **'ر.س'**
  String get galleryCurrency;

  /// No description provided for @galleryAdd.
  ///
  /// In ar, this message translates to:
  /// **'أضف إلى السلة'**
  String get galleryAdd;

  /// No description provided for @galleryLocation.
  ///
  /// In ar, this message translates to:
  /// **'التوصيل إلى العزيزية، مكة المكرمة'**
  String get galleryLocation;

  /// No description provided for @galleryNotifications.
  ///
  /// In ar, this message translates to:
  /// **'الإشعارات'**
  String get galleryNotifications;

  /// No description provided for @galleryCart.
  ///
  /// In ar, this message translates to:
  /// **'السلة'**
  String get galleryCart;

  /// No description provided for @galleryPageTitle.
  ///
  /// In ar, this message translates to:
  /// **'عنوان الصفحة'**
  String get galleryPageTitle;

  /// No description provided for @galleryTabHome.
  ///
  /// In ar, this message translates to:
  /// **'الرئيسية'**
  String get galleryTabHome;

  /// No description provided for @galleryTabServices.
  ///
  /// In ar, this message translates to:
  /// **'الخدمات'**
  String get galleryTabServices;

  /// No description provided for @galleryTabOrders.
  ///
  /// In ar, this message translates to:
  /// **'الطلبات'**
  String get galleryTabOrders;

  /// No description provided for @galleryTabAccount.
  ///
  /// In ar, this message translates to:
  /// **'حسابي'**
  String get galleryTabAccount;

  /// No description provided for @gallerySearchHint.
  ///
  /// In ar, this message translates to:
  /// **'ابحث عن لحوم أو متاجر'**
  String get gallerySearchHint;

  /// No description provided for @galleryFilter.
  ///
  /// In ar, this message translates to:
  /// **'التصفية'**
  String get galleryFilter;

  /// No description provided for @galleryClear.
  ///
  /// In ar, this message translates to:
  /// **'مسح'**
  String get galleryClear;

  /// No description provided for @galleryPinAddress.
  ///
  /// In ar, this message translates to:
  /// **'موقع التوصيل'**
  String get galleryPinAddress;

  /// No description provided for @galleryPinCourier.
  ///
  /// In ar, this message translates to:
  /// **'المندوب'**
  String get galleryPinCourier;

  /// No description provided for @galleryStepReceived.
  ///
  /// In ar, this message translates to:
  /// **'تم استلام الطلب'**
  String get galleryStepReceived;

  /// No description provided for @galleryStepPreparing.
  ///
  /// In ar, this message translates to:
  /// **'جارٍ التجهيز'**
  String get galleryStepPreparing;

  /// No description provided for @galleryStepSlaughtered.
  ///
  /// In ar, this message translates to:
  /// **'ذُبح وجُهّز'**
  String get galleryStepSlaughtered;

  /// No description provided for @galleryStepOnTheWay.
  ///
  /// In ar, this message translates to:
  /// **'في الطريق'**
  String get galleryStepOnTheWay;

  /// No description provided for @galleryStepDelivered.
  ///
  /// In ar, this message translates to:
  /// **'تم التسليم'**
  String get galleryStepDelivered;

  /// No description provided for @galleryTime1.
  ///
  /// In ar, this message translates to:
  /// **'10:02 ص'**
  String get galleryTime1;

  /// No description provided for @galleryTime2.
  ///
  /// In ar, this message translates to:
  /// **'10:15 ص'**
  String get galleryTime2;

  /// No description provided for @galleryTime3.
  ///
  /// In ar, this message translates to:
  /// **'11:30 ص'**
  String get galleryTime3;

  /// No description provided for @galleryTime4.
  ///
  /// In ar, this message translates to:
  /// **'12:10 م'**
  String get galleryTime4;

  /// No description provided for @galleryTime5.
  ///
  /// In ar, this message translates to:
  /// **'12:40 م'**
  String get galleryTime5;

  /// No description provided for @galleryCartTitle.
  ///
  /// In ar, this message translates to:
  /// **'سلتك فارغة'**
  String get galleryCartTitle;

  /// No description provided for @galleryCartBody.
  ///
  /// In ar, this message translates to:
  /// **'أضف منتجات من المتاجر وسنجهّزها لك طازجة.'**
  String get galleryCartBody;

  /// No description provided for @galleryCartAction.
  ///
  /// In ar, this message translates to:
  /// **'تصفّح المنتجات'**
  String get galleryCartAction;

  /// No description provided for @galleryOrdersTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد طلبات بعد'**
  String get galleryOrdersTitle;

  /// No description provided for @galleryOrdersBody.
  ///
  /// In ar, this message translates to:
  /// **'طلباتك السابقة والحالية ستظهر هنا.'**
  String get galleryOrdersBody;

  /// No description provided for @galleryOrdersAction.
  ///
  /// In ar, this message translates to:
  /// **'ابدأ أول طلب'**
  String get galleryOrdersAction;

  /// No description provided for @gallerySearchTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد نتائج'**
  String get gallerySearchTitle;

  /// No description provided for @gallerySearchBody.
  ///
  /// In ar, this message translates to:
  /// **'جرّب كلمات أخرى أو غيّر عوامل التصفية.'**
  String get gallerySearchBody;

  /// No description provided for @gallerySearchAction.
  ///
  /// In ar, this message translates to:
  /// **'مسح التصفية'**
  String get gallerySearchAction;

  /// No description provided for @galleryErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ غير متوقع'**
  String get galleryErrorTitle;

  /// No description provided for @galleryErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل البيانات. حاول مرة أخرى.'**
  String get galleryErrorBody;

  /// No description provided for @galleryOfflineTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا يوجد اتصال بالإنترنت'**
  String get galleryOfflineTitle;

  /// No description provided for @galleryOfflineBody.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من اتصالك ثم أعد المحاولة.'**
  String get galleryOfflineBody;

  /// No description provided for @galleryDeniedTitle.
  ///
  /// In ar, this message translates to:
  /// **'ليست لديك صلاحية'**
  String get galleryDeniedTitle;

  /// No description provided for @galleryDeniedBody.
  ///
  /// In ar, this message translates to:
  /// **'تواصل مع مدير الحساب للحصول على الوصول.'**
  String get galleryDeniedBody;

  /// No description provided for @galleryBack.
  ///
  /// In ar, this message translates to:
  /// **'رجوع'**
  String get galleryBack;

  /// No description provided for @gallerySheetTitle.
  ///
  /// In ar, this message translates to:
  /// **'اختر الحجم'**
  String get gallerySheetTitle;

  /// No description provided for @gallerySheetContent.
  ///
  /// In ar, this message translates to:
  /// **'المحتوى'**
  String get gallerySheetContent;

  /// No description provided for @galleryShowSheet.
  ///
  /// In ar, this message translates to:
  /// **'عرض النافذة السفلية'**
  String get galleryShowSheet;

  /// No description provided for @galleryShowDialog.
  ///
  /// In ar, this message translates to:
  /// **'عرض نافذة التأكيد'**
  String get galleryShowDialog;

  /// No description provided for @galleryShowDestructive.
  ///
  /// In ar, this message translates to:
  /// **'عرض نافذة الحذف'**
  String get galleryShowDestructive;

  /// No description provided for @galleryShowToast.
  ///
  /// In ar, this message translates to:
  /// **'عرض تنبيه'**
  String get galleryShowToast;

  /// No description provided for @galleryDialogTitle.
  ///
  /// In ar, this message translates to:
  /// **'تأكيد الطلب؟'**
  String get galleryDialogTitle;

  /// No description provided for @galleryDialogBody.
  ///
  /// In ar, this message translates to:
  /// **'سيتم إرسال طلبك إلى المتجر فور التأكيد.'**
  String get galleryDialogBody;

  /// No description provided for @galleryConfirm.
  ///
  /// In ar, this message translates to:
  /// **'تأكيد'**
  String get galleryConfirm;

  /// No description provided for @galleryCancel.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء'**
  String get galleryCancel;

  /// No description provided for @galleryDeleteTitle.
  ///
  /// In ar, this message translates to:
  /// **'حذف العنوان؟'**
  String get galleryDeleteTitle;

  /// No description provided for @galleryDeleteBody.
  ///
  /// In ar, this message translates to:
  /// **'لن تتمكن من استرجاع هذا العنوان بعد الحذف.'**
  String get galleryDeleteBody;

  /// No description provided for @galleryDelete.
  ///
  /// In ar, this message translates to:
  /// **'حذف'**
  String get galleryDelete;

  /// No description provided for @galleryToastSuccess.
  ///
  /// In ar, this message translates to:
  /// **'تمت إضافة المنتج إلى السلة'**
  String get galleryToastSuccess;

  /// No description provided for @galleryToastError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر إتمام العملية، حاول مرة أخرى'**
  String get galleryToastError;

  /// No description provided for @galleryToastWarning.
  ///
  /// In ar, this message translates to:
  /// **'الكمية المتاحة محدودة'**
  String get galleryToastWarning;

  /// No description provided for @galleryToastInfo.
  ///
  /// In ar, this message translates to:
  /// **'سيصلك إشعار عند تجهيز الطلب'**
  String get galleryToastInfo;

  /// No description provided for @back.
  ///
  /// In ar, this message translates to:
  /// **'رجوع'**
  String get back;

  /// No description provided for @onboardingTitle1.
  ///
  /// In ar, this message translates to:
  /// **'لحوم طازجة من أفضل المتاجر'**
  String get onboardingTitle1;

  /// No description provided for @onboardingBody1.
  ///
  /// In ar, this message translates to:
  /// **'اختر من متاجر موثّقة، واعرف وقت الذبح وجودة كل قطعة قبل أن تطلب.'**
  String get onboardingBody1;

  /// No description provided for @onboardingTitle2.
  ///
  /// In ar, this message translates to:
  /// **'وصّل طلبك في يومك'**
  String get onboardingTitle2;

  /// No description provided for @onboardingBody2.
  ///
  /// In ar, this message translates to:
  /// **'حدّد يوم التوصيل المناسب لك، وتابع طلبك لحظة بلحظة حتى باب البيت.'**
  String get onboardingBody2;

  /// No description provided for @onboardingTitle3.
  ///
  /// In ar, this message translates to:
  /// **'لكل مناسبة ما يناسبها'**
  String get onboardingTitle3;

  /// No description provided for @onboardingBody3.
  ///
  /// In ar, this message translates to:
  /// **'ذبائح كاملة للولائم والعقائق، تُذبح وتُجهَّز بالتقطيع والتغليف الذي تختاره.'**
  String get onboardingBody3;

  /// No description provided for @onboardingNext.
  ///
  /// In ar, this message translates to:
  /// **'التالي'**
  String get onboardingNext;

  /// No description provided for @onboardingSkip.
  ///
  /// In ar, this message translates to:
  /// **'تخطي'**
  String get onboardingSkip;

  /// No description provided for @onboardingStart.
  ///
  /// In ar, this message translates to:
  /// **'ابدأ الآن'**
  String get onboardingStart;

  /// No description provided for @phoneTitle.
  ///
  /// In ar, this message translates to:
  /// **'أهلًا بك في جزلة'**
  String get phoneTitle;

  /// No description provided for @phoneSubtitle.
  ///
  /// In ar, this message translates to:
  /// **'أدخل رقم جوالك وسنرسل لك رمز التحقق.'**
  String get phoneSubtitle;

  /// No description provided for @phoneLabel.
  ///
  /// In ar, this message translates to:
  /// **'رقم الجوال'**
  String get phoneLabel;

  /// No description provided for @phoneHint.
  ///
  /// In ar, this message translates to:
  /// **'سنرسل لك رمز التحقق'**
  String get phoneHint;

  /// No description provided for @phoneInvalid.
  ///
  /// In ar, this message translates to:
  /// **'أدخل رقم جوال سعودي صحيح مكوّن من 9 أرقام'**
  String get phoneInvalid;

  /// No description provided for @trustVerified.
  ///
  /// In ar, this message translates to:
  /// **'متاجر موثّقة'**
  String get trustVerified;

  /// No description provided for @trustFresh.
  ///
  /// In ar, this message translates to:
  /// **'طازج يوم الذبح'**
  String get trustFresh;

  /// No description provided for @trustDelivery.
  ///
  /// In ar, this message translates to:
  /// **'توصيل في يومك'**
  String get trustDelivery;

  /// No description provided for @termsNotice.
  ///
  /// In ar, this message translates to:
  /// **'بالمتابعة فأنت توافق على {terms} و{privacy}.'**
  String termsNotice(String terms, String privacy);

  /// No description provided for @termsLink.
  ///
  /// In ar, this message translates to:
  /// **'الشروط'**
  String get termsLink;

  /// No description provided for @privacyLink.
  ///
  /// In ar, this message translates to:
  /// **'سياسة الخصوصية'**
  String get privacyLink;

  /// No description provided for @sendCode.
  ///
  /// In ar, this message translates to:
  /// **'إرسال الرمز'**
  String get sendCode;

  /// No description provided for @otpTitle.
  ///
  /// In ar, this message translates to:
  /// **'أدخل رمز التحقق'**
  String get otpTitle;

  /// No description provided for @otpSubtitle.
  ///
  /// In ar, this message translates to:
  /// **'أرسلنا رمزًا من {length} أرقام إلى {phone}'**
  String otpSubtitle(int length, String phone);

  /// No description provided for @otpFieldLabel.
  ///
  /// In ar, this message translates to:
  /// **'رمز التحقق'**
  String get otpFieldLabel;

  /// No description provided for @otpResendIn.
  ///
  /// In ar, this message translates to:
  /// **'إعادة الإرسال بعد {time}'**
  String otpResendIn(String time);

  /// No description provided for @otpResend.
  ///
  /// In ar, this message translates to:
  /// **'إعادة إرسال الرمز'**
  String get otpResend;

  /// No description provided for @otpInvalid.
  ///
  /// In ar, this message translates to:
  /// **'الرمز غير صحيح، حاول مرة أخرى'**
  String get otpInvalid;

  /// No description provided for @otpExpired.
  ///
  /// In ar, this message translates to:
  /// **'انتهت صلاحية الرمز، اطلب رمزًا جديدًا'**
  String get otpExpired;

  /// No description provided for @otpReauthNotice.
  ///
  /// In ar, this message translates to:
  /// **'لأمانك، أكّد أنه أنت قبل حذف الحساب'**
  String get otpReauthNotice;

  /// No description provided for @confirm.
  ///
  /// In ar, this message translates to:
  /// **'تأكيد'**
  String get confirm;

  /// No description provided for @profileTitle.
  ///
  /// In ar, this message translates to:
  /// **'أكمل ملفك'**
  String get profileTitle;

  /// No description provided for @profileSubtitle.
  ///
  /// In ar, this message translates to:
  /// **'نحتاج اسمك لنُجهّز طلباتك ونتواصل معك.'**
  String get profileSubtitle;

  /// No description provided for @editProfileTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعديل الملف'**
  String get editProfileTitle;

  /// No description provided for @fullNameLabel.
  ///
  /// In ar, this message translates to:
  /// **'الاسم الكامل'**
  String get fullNameLabel;

  /// No description provided for @fieldPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'اكتب هنا'**
  String get fieldPlaceholder;

  /// No description provided for @nameRequired.
  ///
  /// In ar, this message translates to:
  /// **'الاسم مطلوب'**
  String get nameRequired;

  /// No description provided for @nameLength.
  ///
  /// In ar, this message translates to:
  /// **'الاسم من 2 إلى 60 حرفًا'**
  String get nameLength;

  /// No description provided for @emailLabel.
  ///
  /// In ar, this message translates to:
  /// **'البريد الإلكتروني (اختياري)'**
  String get emailLabel;

  /// No description provided for @emailHint.
  ///
  /// In ar, this message translates to:
  /// **'لن نرسل لك إلا إشعارات طلباتك'**
  String get emailHint;

  /// No description provided for @emailInvalid.
  ///
  /// In ar, this message translates to:
  /// **'أدخل بريدًا إلكترونيًا صحيحًا'**
  String get emailInvalid;

  /// No description provided for @marketingConsent.
  ///
  /// In ar, this message translates to:
  /// **'أوافق على استلام العروض والأخبار'**
  String get marketingConsent;

  /// No description provided for @saveAndContinue.
  ///
  /// In ar, this message translates to:
  /// **'حفظ ومتابعة'**
  String get saveAndContinue;

  /// No description provided for @save.
  ///
  /// In ar, this message translates to:
  /// **'حفظ'**
  String get save;

  /// No description provided for @tabHome.
  ///
  /// In ar, this message translates to:
  /// **'الرئيسية'**
  String get tabHome;

  /// No description provided for @tabServices.
  ///
  /// In ar, this message translates to:
  /// **'الخدمات'**
  String get tabServices;

  /// No description provided for @tabOrders.
  ///
  /// In ar, this message translates to:
  /// **'الطلبات'**
  String get tabOrders;

  /// No description provided for @tabAccount.
  ///
  /// In ar, this message translates to:
  /// **'حسابي'**
  String get tabAccount;

  /// No description provided for @cart.
  ///
  /// In ar, this message translates to:
  /// **'السلة'**
  String get cart;

  /// No description provided for @accountTitle.
  ///
  /// In ar, this message translates to:
  /// **'حسابي'**
  String get accountTitle;

  /// No description provided for @editProfile.
  ///
  /// In ar, this message translates to:
  /// **'تعديل الملف'**
  String get editProfile;

  /// No description provided for @statOrders.
  ///
  /// In ar, this message translates to:
  /// **'طلبًا'**
  String get statOrders;

  /// No description provided for @statAddresses.
  ///
  /// In ar, this message translates to:
  /// **'عناوين'**
  String get statAddresses;

  /// No description provided for @statAnimals.
  ///
  /// In ar, this message translates to:
  /// **'مواشٍ'**
  String get statAnimals;

  /// No description provided for @statListings.
  ///
  /// In ar, this message translates to:
  /// **'إعلانات'**
  String get statListings;

  /// No description provided for @menuOrders.
  ///
  /// In ar, this message translates to:
  /// **'طلباتي'**
  String get menuOrders;

  /// No description provided for @menuOrdersActive.
  ///
  /// In ar, this message translates to:
  /// **'{count} طلب نشط'**
  String menuOrdersActive(int count);

  /// No description provided for @menuAddresses.
  ///
  /// In ar, this message translates to:
  /// **'عناويني'**
  String get menuAddresses;

  /// No description provided for @menuAnimals.
  ///
  /// In ar, this message translates to:
  /// **'مواشيّ'**
  String get menuAnimals;

  /// No description provided for @menuFeedListings.
  ///
  /// In ar, this message translates to:
  /// **'إعلاناتي في سوق الأعلاف'**
  String get menuFeedListings;

  /// No description provided for @menuPoints.
  ///
  /// In ar, this message translates to:
  /// **'نقاط جزلة'**
  String get menuPoints;

  /// No description provided for @menuPointsValue.
  ///
  /// In ar, this message translates to:
  /// **'{points, plural, =1{نقطة واحدة} =2{نقطتين} few{{points} نقاط} other{{points} نقطة}}'**
  String menuPointsValue(int points);

  /// No description provided for @menuStories.
  ///
  /// In ar, this message translates to:
  /// **'قصص الاستلام'**
  String get menuStories;

  /// No description provided for @menuCharity.
  ///
  /// In ar, this message translates to:
  /// **'صدقاتي · سهم الخير'**
  String get menuCharity;

  /// No description provided for @menuNotifications.
  ///
  /// In ar, this message translates to:
  /// **'الإشعارات'**
  String get menuNotifications;

  /// No description provided for @menuSettings.
  ///
  /// In ar, this message translates to:
  /// **'الإعدادات'**
  String get menuSettings;

  /// No description provided for @menuHelp.
  ///
  /// In ar, this message translates to:
  /// **'المساعدة والدعم'**
  String get menuHelp;

  /// No description provided for @menuTerms.
  ///
  /// In ar, this message translates to:
  /// **'الشروط والأحكام'**
  String get menuTerms;

  /// No description provided for @menuPrivacy.
  ///
  /// In ar, this message translates to:
  /// **'سياسة الخصوصية'**
  String get menuPrivacy;

  /// No description provided for @menuDeleteAccountInfo.
  ///
  /// In ar, this message translates to:
  /// **'حذف الحساب وبياناته'**
  String get menuDeleteAccountInfo;

  /// No description provided for @signOut.
  ///
  /// In ar, this message translates to:
  /// **'تسجيل الخروج'**
  String get signOut;

  /// No description provided for @settingsTitle.
  ///
  /// In ar, this message translates to:
  /// **'الإعدادات'**
  String get settingsTitle;

  /// No description provided for @settingsLanguage.
  ///
  /// In ar, this message translates to:
  /// **'اللغة'**
  String get settingsLanguage;

  /// No description provided for @settingsNotifications.
  ///
  /// In ar, this message translates to:
  /// **'الإشعارات'**
  String get settingsNotifications;

  /// No description provided for @settingsOrderNotifications.
  ///
  /// In ar, this message translates to:
  /// **'إشعارات الطلبات'**
  String get settingsOrderNotifications;

  /// No description provided for @settingsOffers.
  ///
  /// In ar, this message translates to:
  /// **'العروض والأخبار'**
  String get settingsOffers;

  /// No description provided for @settingsLoadError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الإعدادات'**
  String get settingsLoadError;

  /// No description provided for @checkConnection.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من اتصالك ثم حاول مرة أخرى.'**
  String get checkConnection;

  /// No description provided for @deleteAccount.
  ///
  /// In ar, this message translates to:
  /// **'حذف الحساب'**
  String get deleteAccount;

  /// No description provided for @deleteAccountTitle.
  ///
  /// In ar, this message translates to:
  /// **'حذف الحساب؟'**
  String get deleteAccountTitle;

  /// No description provided for @deleteAccountBody.
  ///
  /// In ar, this message translates to:
  /// **'سيتم حذف حسابك وعناوينك وطلباتك السابقة نهائيًا، ولا يمكن التراجع عن ذلك.'**
  String get deleteAccountBody;

  /// No description provided for @cancel.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء'**
  String get cancel;

  /// No description provided for @deleteReasonTitle.
  ///
  /// In ar, this message translates to:
  /// **'لماذا تريد حذف حسابك؟'**
  String get deleteReasonTitle;

  /// No description provided for @deleteReasonHint.
  ///
  /// In ar, this message translates to:
  /// **'اختياري، يساعدنا على التحسّن.'**
  String get deleteReasonHint;

  /// No description provided for @deleteReasonNotUsing.
  ///
  /// In ar, this message translates to:
  /// **'لم أعد أستخدم التطبيق'**
  String get deleteReasonNotUsing;

  /// No description provided for @deleteReasonPrivacy.
  ///
  /// In ar, this message translates to:
  /// **'مخاوف تتعلق بالخصوصية'**
  String get deleteReasonPrivacy;

  /// No description provided for @deleteReasonBadExperience.
  ///
  /// In ar, this message translates to:
  /// **'مررت بتجربة سيئة'**
  String get deleteReasonBadExperience;

  /// No description provided for @deleteReasonOtherAccount.
  ///
  /// In ar, this message translates to:
  /// **'لدي حساب آخر'**
  String get deleteReasonOtherAccount;

  /// No description provided for @deleteReasonOther.
  ///
  /// In ar, this message translates to:
  /// **'سبب آخر'**
  String get deleteReasonOther;

  /// No description provided for @deleteAccountForever.
  ///
  /// In ar, this message translates to:
  /// **'حذف الحساب نهائيًا'**
  String get deleteAccountForever;

  /// No description provided for @accountDeleted.
  ///
  /// In ar, this message translates to:
  /// **'تم حذف حسابك'**
  String get accountDeleted;

  /// No description provided for @guestTitle.
  ///
  /// In ar, this message translates to:
  /// **'سجّل دخولك'**
  String get guestTitle;

  /// No description provided for @guestBody.
  ///
  /// In ar, this message translates to:
  /// **'سجّل دخولك لتتابع طلباتك وعناوينك.'**
  String get guestBody;

  /// No description provided for @signIn.
  ///
  /// In ar, this message translates to:
  /// **'تسجيل الدخول'**
  String get signIn;

  /// No description provided for @comingSoonTitle.
  ///
  /// In ar, this message translates to:
  /// **'قريبًا'**
  String get comingSoonTitle;

  /// No description provided for @comingSoonBody.
  ///
  /// In ar, this message translates to:
  /// **'هذا القسم قيد التجهيز.'**
  String get comingSoonBody;

  /// No description provided for @clear.
  ///
  /// In ar, this message translates to:
  /// **'مسح'**
  String get clear;

  /// No description provided for @locAddAddressTitle.
  ///
  /// In ar, this message translates to:
  /// **'إضافة عنوان'**
  String get locAddAddressTitle;

  /// No description provided for @locSearchHint.
  ///
  /// In ar, this message translates to:
  /// **'ابحث عن حي أو شارع'**
  String get locSearchHint;

  /// No description provided for @locSearchActiveHint.
  ///
  /// In ar, this message translates to:
  /// **'ابحث عن عنوان أو حي'**
  String get locSearchActiveHint;

  /// No description provided for @locMoveHint.
  ///
  /// In ar, this message translates to:
  /// **'حرّك الخريطة لضبط الدبوس على موقعك.'**
  String get locMoveHint;

  /// No description provided for @locConfirm.
  ///
  /// In ar, this message translates to:
  /// **'تأكيد الموقع'**
  String get locConfirm;

  /// No description provided for @locPinLabel.
  ///
  /// In ar, this message translates to:
  /// **'موقع التوصيل'**
  String get locPinLabel;

  /// No description provided for @locOutOfCoverageBanner.
  ///
  /// In ar, this message translates to:
  /// **'عذرًا، لا نوصّل إلى هذا الموقع حاليًا.'**
  String get locOutOfCoverageBanner;

  /// No description provided for @locPermTitle.
  ///
  /// In ar, this message translates to:
  /// **'تحديد موقع التوصيل'**
  String get locPermTitle;

  /// No description provided for @locPermBody.
  ///
  /// In ar, this message translates to:
  /// **'نستخدم موقعك لتحديد عنوان التوصيل بدقة والتأكد أنه داخل منطقة الخدمة.'**
  String get locPermBody;

  /// No description provided for @locPermManual.
  ///
  /// In ar, this message translates to:
  /// **'إدخال العنوان يدويًا'**
  String get locPermManual;

  /// No description provided for @locPermAllow.
  ///
  /// In ar, this message translates to:
  /// **'متابعة'**
  String get locPermAllow;

  /// No description provided for @locPermDeniedTitle.
  ///
  /// In ar, this message translates to:
  /// **'إذن الموقع متوقف'**
  String get locPermDeniedTitle;

  /// No description provided for @locPermDeniedBody.
  ///
  /// In ar, this message translates to:
  /// **'فعّل إذن الموقع من إعدادات الجهاز، أو أدخل عنوانك يدويًا.'**
  String get locPermDeniedBody;

  /// No description provided for @locPermOpenSettings.
  ///
  /// In ar, this message translates to:
  /// **'فتح الإعدادات'**
  String get locPermOpenSettings;

  /// No description provided for @locPermLoadingTitle.
  ///
  /// In ar, this message translates to:
  /// **'نحدد موقعك'**
  String get locPermLoadingTitle;

  /// No description provided for @locPermLoadingBody.
  ///
  /// In ar, this message translates to:
  /// **'لحظات ونجد موقعك الحالي…'**
  String get locPermLoadingBody;

  /// No description provided for @locPermErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحديد موقعك'**
  String get locPermErrorTitle;

  /// No description provided for @locPermErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'تأكد من تفعيل خدمة الموقع في جهازك ثم حاول مرة أخرى.'**
  String get locPermErrorBody;

  /// No description provided for @locOutScreenTitle.
  ///
  /// In ar, this message translates to:
  /// **'الموقع'**
  String get locOutScreenTitle;

  /// No description provided for @locOutTitle.
  ///
  /// In ar, this message translates to:
  /// **'خارج نطاق التوصيل'**
  String get locOutTitle;

  /// No description provided for @locOutBody.
  ///
  /// In ar, this message translates to:
  /// **'لا نوصّل إلى هذا الموقع حتى الآن. اختر موقعًا آخر داخل مناطق الخدمة.'**
  String get locOutBody;

  /// No description provided for @locOutChange.
  ///
  /// In ar, this message translates to:
  /// **'تغيير الموقع'**
  String get locOutChange;

  /// No description provided for @locOutPickup.
  ///
  /// In ar, this message translates to:
  /// **'تصفّح واستلم من المتجر'**
  String get locOutPickup;

  /// No description provided for @locOutCities.
  ///
  /// In ar, this message translates to:
  /// **'المناطق المتاحة حاليًا: {cities}.'**
  String locOutCities(String cities);

  /// No description provided for @locOutChecking.
  ///
  /// In ar, this message translates to:
  /// **'نتحقق من تغطية موقعك…'**
  String get locOutChecking;

  /// No description provided for @locOutErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر التحقق من التغطية'**
  String get locOutErrorTitle;

  /// No description provided for @locOutErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء التحقق من موقعك. حاول مرة أخرى.'**
  String get locOutErrorBody;

  /// No description provided for @locHomeOutOfCoverage.
  ///
  /// In ar, this message translates to:
  /// **'خارج نطاق التوصيل: تصفّح واطلب الاستلام من المتجر.'**
  String get locHomeOutOfCoverage;

  /// No description provided for @locChoose.
  ///
  /// In ar, this message translates to:
  /// **'اختر موقعك'**
  String get locChoose;

  /// No description provided for @listSeparator.
  ///
  /// In ar, this message translates to:
  /// **'، '**
  String get listSeparator;

  /// No description provided for @addrTitle.
  ///
  /// In ar, this message translates to:
  /// **'عناويني'**
  String get addrTitle;

  /// No description provided for @addrDefault.
  ///
  /// In ar, this message translates to:
  /// **'افتراضي'**
  String get addrDefault;

  /// No description provided for @addrOutOfCoverage.
  ///
  /// In ar, this message translates to:
  /// **'خارج النطاق'**
  String get addrOutOfCoverage;

  /// No description provided for @addrAdd.
  ///
  /// In ar, this message translates to:
  /// **'إضافة عنوان جديد'**
  String get addrAdd;

  /// No description provided for @addrAddShort.
  ///
  /// In ar, this message translates to:
  /// **'إضافة عنوان'**
  String get addrAddShort;

  /// No description provided for @addrEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد عناوين بعد'**
  String get addrEmptyTitle;

  /// No description provided for @addrEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'أضف عنوانك لنعرف المتاجر القريبة منك ونوصّل إليك.'**
  String get addrEmptyBody;

  /// No description provided for @addrLoadError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل العناوين'**
  String get addrLoadError;

  /// No description provided for @addrLoadErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب عناوينك. حاول مرة أخرى.'**
  String get addrLoadErrorBody;

  /// No description provided for @addrEdit.
  ///
  /// In ar, this message translates to:
  /// **'تعديل العنوان'**
  String get addrEdit;

  /// No description provided for @addrNewTitle.
  ///
  /// In ar, this message translates to:
  /// **'عنوان جديد'**
  String get addrNewTitle;

  /// No description provided for @addrLabel.
  ///
  /// In ar, this message translates to:
  /// **'اسم العنوان'**
  String get addrLabel;

  /// No description provided for @addrLabelRequired.
  ///
  /// In ar, this message translates to:
  /// **'اسم العنوان مطلوب'**
  String get addrLabelRequired;

  /// No description provided for @addrCity.
  ///
  /// In ar, this message translates to:
  /// **'المدينة'**
  String get addrCity;

  /// No description provided for @addrDistrict.
  ///
  /// In ar, this message translates to:
  /// **'الحي'**
  String get addrDistrict;

  /// No description provided for @addrDistrictRequired.
  ///
  /// In ar, this message translates to:
  /// **'الحي مطلوب'**
  String get addrDistrictRequired;

  /// No description provided for @addrStreet.
  ///
  /// In ar, this message translates to:
  /// **'الشارع وتفاصيل المبنى'**
  String get addrStreet;

  /// No description provided for @addrDriverNotes.
  ///
  /// In ar, this message translates to:
  /// **'ملاحظات للسائق (اختياري)'**
  String get addrDriverNotes;

  /// No description provided for @addrDriverNotesHint.
  ///
  /// In ar, this message translates to:
  /// **'مثلًا: البوابة الخلفية، الدور الثاني'**
  String get addrDriverNotesHint;

  /// No description provided for @addrMakeDefault.
  ///
  /// In ar, this message translates to:
  /// **'اجعله العنوان الافتراضي'**
  String get addrMakeDefault;

  /// No description provided for @addrChangeOnMap.
  ///
  /// In ar, this message translates to:
  /// **'تغيير الموقع على الخريطة'**
  String get addrChangeOnMap;

  /// No description provided for @addrSave.
  ///
  /// In ar, this message translates to:
  /// **'حفظ التغييرات'**
  String get addrSave;

  /// No description provided for @addrSaveNew.
  ///
  /// In ar, this message translates to:
  /// **'حفظ العنوان'**
  String get addrSaveNew;

  /// No description provided for @addrDelete.
  ///
  /// In ar, this message translates to:
  /// **'حذف العنوان'**
  String get addrDelete;

  /// No description provided for @addrDeleteTitle.
  ///
  /// In ar, this message translates to:
  /// **'حذف العنوان؟'**
  String get addrDeleteTitle;

  /// No description provided for @addrDeleteBody.
  ///
  /// In ar, this message translates to:
  /// **'لن تتمكن من استرجاع هذا العنوان بعد الحذف.'**
  String get addrDeleteBody;

  /// No description provided for @delete.
  ///
  /// In ar, this message translates to:
  /// **'حذف'**
  String get delete;

  /// No description provided for @addrLockedNotice.
  ///
  /// In ar, this message translates to:
  /// **'هذا العنوان مرتبط بطلب قيد التنفيذ، ولا يمكن تعديله أو حذفه حتى يكتمل الطلب.'**
  String get addrLockedNotice;

  /// No description provided for @addrLockedLabel.
  ///
  /// In ar, this message translates to:
  /// **'عنوان مقفل'**
  String get addrLockedLabel;

  /// No description provided for @addrOutOfCoverageNotice.
  ///
  /// In ar, this message translates to:
  /// **'هذا العنوان خارج نطاق التوصيل حاليًا. يمكنك حفظه، والاستلام من المتجر متاح.'**
  String get addrOutOfCoverageNotice;

  /// No description provided for @addrLimitReached.
  ///
  /// In ar, this message translates to:
  /// **'وصلت إلى الحد الأقصى من العناوين ({limit}). احذف عنوانًا لإضافة آخر.'**
  String addrLimitReached(int limit);

  /// No description provided for @seeAll.
  ///
  /// In ar, this message translates to:
  /// **'الكل'**
  String get seeAll;

  /// No description provided for @filters.
  ///
  /// In ar, this message translates to:
  /// **'تصفية'**
  String get filters;

  /// No description provided for @currency.
  ///
  /// In ar, this message translates to:
  /// **'ر.س'**
  String get currency;

  /// No description provided for @addToCart.
  ///
  /// In ar, this message translates to:
  /// **'أضف إلى السلة'**
  String get addToCart;

  /// No description provided for @freshToday.
  ///
  /// In ar, this message translates to:
  /// **'ذُبح اليوم'**
  String get freshToday;

  /// No description provided for @unavailableNow.
  ///
  /// In ar, this message translates to:
  /// **'غير متاح حاليًا'**
  String get unavailableNow;

  /// No description provided for @offlineTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا يوجد اتصال بالإنترنت'**
  String get offlineTitle;

  /// No description provided for @offlineBody.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من اتصالك ثم أعد المحاولة.'**
  String get offlineBody;

  /// No description provided for @loadMoreFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل المزيد.'**
  String get loadMoreFailed;

  /// No description provided for @timeAm.
  ///
  /// In ar, this message translates to:
  /// **'ص'**
  String get timeAm;

  /// No description provided for @timePm.
  ///
  /// In ar, this message translates to:
  /// **'م'**
  String get timePm;

  /// No description provided for @homeSearchHint.
  ///
  /// In ar, this message translates to:
  /// **'ابحث عن لحوم أو متاجر'**
  String get homeSearchHint;

  /// No description provided for @homeCategories.
  ///
  /// In ar, this message translates to:
  /// **'الأقسام'**
  String get homeCategories;

  /// No description provided for @homeBestSellers.
  ///
  /// In ar, this message translates to:
  /// **'الأكثر مبيعًا'**
  String get homeBestSellers;

  /// No description provided for @homePartnerStores.
  ///
  /// In ar, this message translates to:
  /// **'متاجر شريكة'**
  String get homePartnerStores;

  /// No description provided for @homeStoresPaused.
  ///
  /// In ar, this message translates to:
  /// **'المتاجر القريبة منك متوقفة مؤقتًا. تصفّح الآن واطلب عند عودتها.'**
  String get homeStoresPaused;

  /// No description provided for @homeEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد متاجر في منطقتك بعد'**
  String get homeEmptyTitle;

  /// No description provided for @homeEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'نعمل على الوصول إلى حيّك قريبًا. جرّب عنوانًا آخر.'**
  String get homeEmptyBody;

  /// No description provided for @homeChangeAddress.
  ///
  /// In ar, this message translates to:
  /// **'تغيير العنوان'**
  String get homeChangeAddress;

  /// No description provided for @homeErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الصفحة الرئيسية'**
  String get homeErrorTitle;

  /// No description provided for @homeErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب المتاجر والمنتجات. حاول مرة أخرى.'**
  String get homeErrorBody;

  /// No description provided for @categoriesSubtitle.
  ///
  /// In ar, this message translates to:
  /// **'اختر القسم الذي يناسب طلبك.'**
  String get categoriesSubtitle;

  /// No description provided for @categoriesComing.
  ///
  /// In ar, this message translates to:
  /// **'أقسام قادمة'**
  String get categoriesComing;

  /// No description provided for @categoriesEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد أقسام متاحة'**
  String get categoriesEmptyTitle;

  /// No description provided for @categoriesEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'لا تتوفر أقسام في منطقتك حاليًا. تحقق مرة أخرى قريبًا.'**
  String get categoriesEmptyBody;

  /// No description provided for @backToHome.
  ///
  /// In ar, this message translates to:
  /// **'العودة للرئيسية'**
  String get backToHome;

  /// No description provided for @categoriesErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الأقسام'**
  String get categoriesErrorTitle;

  /// No description provided for @categoriesErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب الأقسام. حاول مرة أخرى.'**
  String get categoriesErrorBody;

  /// No description provided for @categoryEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد منتجات في هذا القسم بعد'**
  String get categoryEmptyTitle;

  /// No description provided for @categoryEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'تصفّح الأقسام الأخرى أو عُد لاحقًا.'**
  String get categoryEmptyBody;

  /// No description provided for @productsErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل المنتجات'**
  String get productsErrorTitle;

  /// No description provided for @productsErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب المنتجات. حاول مرة أخرى.'**
  String get productsErrorBody;

  /// No description provided for @sortPopular.
  ///
  /// In ar, this message translates to:
  /// **'الأكثر مبيعًا'**
  String get sortPopular;

  /// No description provided for @sortPriceAsc.
  ///
  /// In ar, this message translates to:
  /// **'الأقل سعرًا'**
  String get sortPriceAsc;

  /// No description provided for @sortPriceDesc.
  ///
  /// In ar, this message translates to:
  /// **'الأعلى سعرًا'**
  String get sortPriceDesc;

  /// No description provided for @storeRating.
  ///
  /// In ar, this message translates to:
  /// **'{rating} ({count} تقييم)'**
  String storeRating(String rating, int count);

  /// No description provided for @storeOpenUntil.
  ///
  /// In ar, this message translates to:
  /// **'مفتوح حتى {time}'**
  String storeOpenUntil(String time);

  /// No description provided for @storeClosedNow.
  ///
  /// In ar, this message translates to:
  /// **'مغلق الآن'**
  String get storeClosedNow;

  /// No description provided for @storeDeliveryIn.
  ///
  /// In ar, this message translates to:
  /// **'توصيل خلال {minutes} دقيقة'**
  String storeDeliveryIn(int minutes);

  /// No description provided for @storeMinOrder.
  ///
  /// In ar, this message translates to:
  /// **'الحد الأدنى للطلب {amount} ر.س'**
  String storeMinOrder(String amount);

  /// No description provided for @storeClosedOpensTomorrow.
  ///
  /// In ar, this message translates to:
  /// **'المتجر مغلق الآن ويفتح غدًا {time}. يمكنك تصفّح المنتجات والطلب عند فتحه.'**
  String storeClosedOpensTomorrow(String time);

  /// No description provided for @storeClosedOpensAt.
  ///
  /// In ar, this message translates to:
  /// **'المتجر مغلق الآن ويفتح {time}. يمكنك تصفّح المنتجات والطلب عند فتحه.'**
  String storeClosedOpensAt(String time);

  /// No description provided for @storeClosedNotice.
  ///
  /// In ar, this message translates to:
  /// **'المتجر مغلق الآن. يمكنك تصفّح المنتجات والطلب عند فتحه.'**
  String get storeClosedNotice;

  /// No description provided for @storeEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد منتجات حاليًا'**
  String get storeEmptyTitle;

  /// No description provided for @storeEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'لم يضف هذا المتجر منتجات بعد. جرّب متجرًا آخر.'**
  String get storeEmptyBody;

  /// No description provided for @storeBrowseStores.
  ///
  /// In ar, this message translates to:
  /// **'تصفّح المتاجر'**
  String get storeBrowseStores;

  /// No description provided for @storeErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل المتجر'**
  String get storeErrorTitle;

  /// No description provided for @storeErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب بيانات المتجر. حاول مرة أخرى.'**
  String get storeErrorBody;

  /// No description provided for @storeInfo.
  ///
  /// In ar, this message translates to:
  /// **'معلومات المتجر'**
  String get storeInfo;

  /// No description provided for @storeHours.
  ///
  /// In ar, this message translates to:
  /// **'ساعات العمل'**
  String get storeHours;

  /// No description provided for @storeHoursValue.
  ///
  /// In ar, this message translates to:
  /// **'{opens} – {closes}'**
  String storeHoursValue(String opens, String closes);

  /// No description provided for @storeLocation.
  ///
  /// In ar, this message translates to:
  /// **'الموقع'**
  String get storeLocation;

  /// No description provided for @storePickup.
  ///
  /// In ar, this message translates to:
  /// **'الاستلام من المتجر'**
  String get storePickup;

  /// No description provided for @storePickupYes.
  ///
  /// In ar, this message translates to:
  /// **'متاح'**
  String get storePickupYes;

  /// No description provided for @storePickupNo.
  ///
  /// In ar, this message translates to:
  /// **'غير متاح'**
  String get storePickupNo;

  /// No description provided for @storesTitle.
  ///
  /// In ar, this message translates to:
  /// **'المتاجر'**
  String get storesTitle;

  /// No description provided for @searchTitle.
  ///
  /// In ar, this message translates to:
  /// **'البحث'**
  String get searchTitle;

  /// No description provided for @searchRecent.
  ///
  /// In ar, this message translates to:
  /// **'عمليات البحث الأخيرة'**
  String get searchRecent;

  /// No description provided for @searchPopular.
  ///
  /// In ar, this message translates to:
  /// **'الأكثر بحثًا'**
  String get searchPopular;

  /// No description provided for @searchResultsFor.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{نتيجة واحدة} =2{نتيجتان} few{{count} نتائج} other{{count} نتيجة}} لـ «{query}»'**
  String searchResultsFor(int count, String query);

  /// No description provided for @searchResults.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{نتيجة واحدة} =2{نتيجتان} few{{count} نتائج} other{{count} نتيجة}}'**
  String searchResults(int count);

  /// No description provided for @searchNoResultsFor.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد نتائج لـ «{query}»'**
  String searchNoResultsFor(String query);

  /// No description provided for @searchNoResults.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد نتائج'**
  String get searchNoResults;

  /// No description provided for @searchNoResultsBody.
  ///
  /// In ar, this message translates to:
  /// **'جرّب كلمات أخرى أو غيّر عوامل التصفية.'**
  String get searchNoResultsBody;

  /// No description provided for @searchClearFilters.
  ///
  /// In ar, this message translates to:
  /// **'مسح التصفية'**
  String get searchClearFilters;

  /// No description provided for @searchErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تنفيذ البحث'**
  String get searchErrorTitle;

  /// No description provided for @searchErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء البحث. حاول مرة أخرى.'**
  String get searchErrorBody;

  /// No description provided for @searchFilterCount.
  ///
  /// In ar, this message translates to:
  /// **'تصفية ({count})'**
  String searchFilterCount(int count);

  /// No description provided for @searchFiltersTitle.
  ///
  /// In ar, this message translates to:
  /// **'تصفية النتائج'**
  String get searchFiltersTitle;

  /// No description provided for @searchPrice.
  ///
  /// In ar, this message translates to:
  /// **'السعر (ر.س)'**
  String get searchPrice;

  /// No description provided for @searchPriceMin.
  ///
  /// In ar, this message translates to:
  /// **'من {price} ر.س'**
  String searchPriceMin(String price);

  /// No description provided for @searchPriceMax.
  ///
  /// In ar, this message translates to:
  /// **'إلى {price} ر.س'**
  String searchPriceMax(String price);

  /// No description provided for @searchPriceUpTo.
  ///
  /// In ar, this message translates to:
  /// **'حتى {price} ر.س'**
  String searchPriceUpTo(String price);

  /// No description provided for @searchPriceRange.
  ///
  /// In ar, this message translates to:
  /// **'{min}–{max} ر.س'**
  String searchPriceRange(String min, String max);

  /// No description provided for @searchStore.
  ///
  /// In ar, this message translates to:
  /// **'المتجر'**
  String get searchStore;

  /// No description provided for @searchCategory.
  ///
  /// In ar, this message translates to:
  /// **'القسم'**
  String get searchCategory;

  /// No description provided for @searchSort.
  ///
  /// In ar, this message translates to:
  /// **'الترتيب'**
  String get searchSort;

  /// No description provided for @searchAvailableOnly.
  ///
  /// In ar, this message translates to:
  /// **'المتاح الآن فقط'**
  String get searchAvailableOnly;

  /// No description provided for @searchAvailable.
  ///
  /// In ar, this message translates to:
  /// **'المتاح الآن'**
  String get searchAvailable;

  /// No description provided for @searchShowCount.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =0{لا توجد نتائج} =1{عرض نتيجة واحدة} =2{عرض نتيجتين} few{عرض {count} نتائج} other{عرض {count} نتيجة}}'**
  String searchShowCount(int count);

  /// No description provided for @searchShowResults.
  ///
  /// In ar, this message translates to:
  /// **'عرض النتائج'**
  String get searchShowResults;

  /// No description provided for @searchReset.
  ///
  /// In ar, this message translates to:
  /// **'إعادة ضبط'**
  String get searchReset;

  /// No description provided for @productTitle.
  ///
  /// In ar, this message translates to:
  /// **'تفاصيل المنتج'**
  String get productTitle;

  /// No description provided for @productUnavailableNotice.
  ///
  /// In ar, this message translates to:
  /// **'هذا المنتج غير متاح حاليًا.'**
  String get productUnavailableNotice;

  /// No description provided for @productSlaughteredAt.
  ///
  /// In ar, this message translates to:
  /// **'ذُبح اليوم {time}'**
  String productSlaughteredAt(String time);

  /// No description provided for @productDeliveredWithin.
  ///
  /// In ar, this message translates to:
  /// **'{hours, plural, =1{يُبرَّد ويُسلَّم طازجًا خلال ساعة} =2{يُبرَّد ويُسلَّم طازجًا خلال ساعتين} few{يُبرَّد ويُسلَّم طازجًا خلال {hours} ساعات} other{يُبرَّد ويُسلَّم طازجًا خلال {hours} ساعة}}'**
  String productDeliveredWithin(int hours);

  /// No description provided for @productSize.
  ///
  /// In ar, this message translates to:
  /// **'الحجم'**
  String get productSize;

  /// No description provided for @productRequiredOne.
  ///
  /// In ar, this message translates to:
  /// **'مطلوب · اختر واحدًا'**
  String get productRequiredOne;

  /// No description provided for @productCut.
  ///
  /// In ar, this message translates to:
  /// **'التقطيع'**
  String get productCut;

  /// No description provided for @productPackaging.
  ///
  /// In ar, this message translates to:
  /// **'التغليف'**
  String get productPackaging;

  /// No description provided for @productPackagingHint.
  ///
  /// In ar, this message translates to:
  /// **'بعض الخيارات تتغيّر حسب التقطيع'**
  String get productPackagingHint;

  /// No description provided for @productExclusions.
  ///
  /// In ar, this message translates to:
  /// **'الاستثناءات'**
  String get productExclusions;

  /// No description provided for @productExclusionsHint.
  ///
  /// In ar, this message translates to:
  /// **'اختياري · نُزيلها لك أثناء التقطيع'**
  String get productExclusionsHint;

  /// No description provided for @productNotes.
  ///
  /// In ar, this message translates to:
  /// **'ملاحظات للجزّار (اختياري)'**
  String get productNotes;

  /// No description provided for @productNotesPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'اكتب هنا'**
  String get productNotesPlaceholder;

  /// No description provided for @productNotesExample.
  ///
  /// In ar, this message translates to:
  /// **'مثال: شرائح رفيعة وبدون تتبيل'**
  String get productNotesExample;

  /// No description provided for @productQuantity.
  ///
  /// In ar, this message translates to:
  /// **'الكمية'**
  String get productQuantity;

  /// No description provided for @productDecrease.
  ///
  /// In ar, this message translates to:
  /// **'إنقاص الكمية'**
  String get productDecrease;

  /// No description provided for @productIncrease.
  ///
  /// In ar, this message translates to:
  /// **'زيادة الكمية'**
  String get productIncrease;

  /// No description provided for @productFree.
  ///
  /// In ar, this message translates to:
  /// **'مجاني'**
  String get productFree;

  /// No description provided for @productExtra.
  ///
  /// In ar, this message translates to:
  /// **'+{amount} ر.س'**
  String productExtra(String amount);

  /// No description provided for @productPrice.
  ///
  /// In ar, this message translates to:
  /// **'{amount} ر.س'**
  String productPrice(String amount);

  /// No description provided for @weightGrams.
  ///
  /// In ar, this message translates to:
  /// **'{n} جم'**
  String weightGrams(String n);

  /// No description provided for @weightKg.
  ///
  /// In ar, this message translates to:
  /// **'{n} كجم'**
  String weightKg(String n);

  /// No description provided for @productIncompatible.
  ///
  /// In ar, this message translates to:
  /// **'غير متاح مع التقطيع المختار: {cut}'**
  String productIncompatible(String cut);

  /// No description provided for @productIncompatibleHelp.
  ///
  /// In ar, this message translates to:
  /// **'غيّر التقطيع إلى {cuts} لاختيار هذا الخيار.'**
  String productIncompatibleHelp(String cuts);

  /// No description provided for @productQuoted.
  ///
  /// In ar, this message translates to:
  /// **'«{name}»'**
  String productQuoted(String name);

  /// No description provided for @productOr.
  ///
  /// In ar, this message translates to:
  /// **' أو '**
  String get productOr;

  /// No description provided for @productTotal.
  ///
  /// In ar, this message translates to:
  /// **'الإجمالي'**
  String get productTotal;

  /// No description provided for @productPriceDetails.
  ///
  /// In ar, this message translates to:
  /// **'تفاصيل السعر'**
  String get productPriceDetails;

  /// No description provided for @productPointsToEarn.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{تكسب نقطة واحدة} =2{تكسب نقطتين} few{تكسب {count} نقاط} other{تكسب {count} نقطة}}'**
  String productPointsToEarn(int count);

  /// No description provided for @productCutLine.
  ///
  /// In ar, this message translates to:
  /// **'التقطيع ({cut})'**
  String productCutLine(String cut);

  /// No description provided for @productDelivery.
  ///
  /// In ar, this message translates to:
  /// **'التوصيل'**
  String get productDelivery;

  /// No description provided for @productDeliveryAtCheckout.
  ///
  /// In ar, this message translates to:
  /// **'يُحسب في الدفع'**
  String get productDeliveryAtCheckout;

  /// No description provided for @productUnavailable.
  ///
  /// In ar, this message translates to:
  /// **'غير متاح'**
  String get productUnavailable;

  /// No description provided for @productChooseCut.
  ///
  /// In ar, this message translates to:
  /// **'اختر طريقة التقطيع قبل الإضافة إلى السلة'**
  String get productChooseCut;

  /// No description provided for @productErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل المنتج'**
  String get productErrorTitle;

  /// No description provided for @productErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب تفاصيل المنتج. حاول مرة أخرى.'**
  String get productErrorBody;

  /// No description provided for @productAdded.
  ///
  /// In ar, this message translates to:
  /// **'أُضيفت القطعة إلى السلة'**
  String get productAdded;

  /// No description provided for @checkoutTitle.
  ///
  /// In ar, this message translates to:
  /// **'إتمام الطلب'**
  String get checkoutTitle;

  /// No description provided for @cartReplaceTitle.
  ///
  /// In ar, this message translates to:
  /// **'استبدال السلة؟'**
  String get cartReplaceTitle;

  /// No description provided for @cartReplaceBody.
  ///
  /// In ar, this message translates to:
  /// **'سلتك فيها منتجات من {vendor}. السلة تجمع متجرًا واحدًا، فإضافة هذا المنتج تفرّغها وتبدأ سلة جديدة.'**
  String cartReplaceBody(String vendor);

  /// No description provided for @cartAnotherStore.
  ///
  /// In ar, this message translates to:
  /// **'متجر آخر'**
  String get cartAnotherStore;

  /// No description provided for @cartReplace.
  ///
  /// In ar, this message translates to:
  /// **'استبدال'**
  String get cartReplace;

  /// No description provided for @cartEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'سلتك فارغة'**
  String get cartEmptyTitle;

  /// No description provided for @cartEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'أضف منتجات من المتاجر وسنجهّزها لك طازجة.'**
  String get cartEmptyBody;

  /// No description provided for @cartBrowse.
  ///
  /// In ar, this message translates to:
  /// **'تصفّح المنتجات'**
  String get cartBrowse;

  /// No description provided for @cartErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل السلة'**
  String get cartErrorTitle;

  /// No description provided for @cartErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من اتصالك ثم حاول مرة أخرى.'**
  String get cartErrorBody;

  /// No description provided for @cartMinOrder.
  ///
  /// In ar, this message translates to:
  /// **'الحد الأدنى للطلب {amount} ر.س'**
  String cartMinOrder(String amount);

  /// No description provided for @cartMinOrderRemaining.
  ///
  /// In ar, this message translates to:
  /// **'أضف {amount} ر.س من المنتجات لإكمال طلبك.'**
  String cartMinOrderRemaining(String amount);

  /// No description provided for @cartCouponLabel.
  ///
  /// In ar, this message translates to:
  /// **'رمز الخصم · اختياري'**
  String get cartCouponLabel;

  /// No description provided for @cartCouponPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'أدخل رمز الخصم'**
  String get cartCouponPlaceholder;

  /// No description provided for @cartCouponApply.
  ///
  /// In ar, this message translates to:
  /// **'تطبيق'**
  String get cartCouponApply;

  /// No description provided for @cartCouponRemove.
  ///
  /// In ar, this message translates to:
  /// **'إزالة'**
  String get cartCouponRemove;

  /// No description provided for @cartCouponApplied.
  ///
  /// In ar, this message translates to:
  /// **'تم تطبيق الرمز {code}'**
  String cartCouponApplied(String code);

  /// No description provided for @cartSubtotal.
  ///
  /// In ar, this message translates to:
  /// **'المجموع الفرعي'**
  String get cartSubtotal;

  /// No description provided for @cartDeliveryFee.
  ///
  /// In ar, this message translates to:
  /// **'رسوم التوصيل'**
  String get cartDeliveryFee;

  /// No description provided for @cartVat.
  ///
  /// In ar, this message translates to:
  /// **'منها ضريبة القيمة المضافة 15%'**
  String get cartVat;

  /// No description provided for @cartTotal.
  ///
  /// In ar, this message translates to:
  /// **'الإجمالي'**
  String get cartTotal;

  /// No description provided for @cartCheckout.
  ///
  /// In ar, this message translates to:
  /// **'متابعة إلى الدفع'**
  String get cartCheckout;

  /// No description provided for @cartCheckoutSoon.
  ///
  /// In ar, this message translates to:
  /// **'الدفع من التطبيق قادم قريبًا، وسلتك محفوظة على هذا الجهاز.'**
  String get cartCheckoutSoon;

  /// No description provided for @cartRemove.
  ///
  /// In ar, this message translates to:
  /// **'حذف'**
  String get cartRemove;

  /// No description provided for @cartUnavailable.
  ///
  /// In ar, this message translates to:
  /// **'غير متوفر'**
  String get cartUnavailable;

  /// No description provided for @cartItemGone.
  ///
  /// In ar, this message translates to:
  /// **'منتج لم يعد متوفرًا'**
  String get cartItemGone;

  /// No description provided for @cartIssueUnavailable.
  ///
  /// In ar, this message translates to:
  /// **'«{name}» لم يعد متوفرًا. احذفه لإكمال طلبك.'**
  String cartIssueUnavailable(String name);

  /// No description provided for @cartIssuePrice.
  ///
  /// In ar, this message translates to:
  /// **'تغيّر سعر «{name}» من {old} إلى {now} ر.س.'**
  String cartIssuePrice(String name, String old, String now);

  /// No description provided for @cartIssueAccept.
  ///
  /// In ar, this message translates to:
  /// **'موافق'**
  String get cartIssueAccept;

  /// No description provided for @cartMergeReplaced.
  ///
  /// In ar, this message translates to:
  /// **'استبدلنا سلتك السابقة بالمنتجات التي أضفتها قبل تسجيل الدخول.'**
  String get cartMergeReplaced;

  /// No description provided for @cartMergeSkipped.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{لم ننقل منتجًا واحدًا لأنه لم يعد متوفرًا.} =2{لم ننقل منتجين لأنهما لم يعودا متوفرين.} few{لم ننقل {count} منتجات لأنها لم تعد متوفرة.} many{لم ننقل {count} منتجًا لأنها لم تعد متوفرة.} other{لم ننقل {count} منتج لأنها لم تعد متوفرة.}}'**
  String cartMergeSkipped(int count);

  /// No description provided for @errCouponNotFound.
  ///
  /// In ar, this message translates to:
  /// **'رمز الخصم غير صحيح.'**
  String get errCouponNotFound;

  /// No description provided for @errCouponExpired.
  ///
  /// In ar, this message translates to:
  /// **'انتهت صلاحية رمز الخصم.'**
  String get errCouponExpired;

  /// No description provided for @cartMergePending.
  ///
  /// In ar, this message translates to:
  /// **'لم ننقل بعد المنتجات التي أضفتها قبل تسجيل الدخول؛ ما زالت محفوظة على جهازك.'**
  String get cartMergePending;

  /// No description provided for @errCouponMinOrderAmount.
  ///
  /// In ar, this message translates to:
  /// **'قيمة سلتك أقل من الحد الأدنى لهذا الرمز ({amount} ر.س).'**
  String errCouponMinOrderAmount(String amount);

  /// No description provided for @errCouponMinOrder.
  ///
  /// In ar, this message translates to:
  /// **'قيمة سلتك أقل من الحد الأدنى لهذا الرمز.'**
  String get errCouponMinOrder;

  /// No description provided for @errCouponNotApplicable.
  ///
  /// In ar, this message translates to:
  /// **'هذا الرمز لا ينطبق على منتجات سلتك.'**
  String get errCouponNotApplicable;

  /// No description provided for @errCouponLimitReached.
  ///
  /// In ar, this message translates to:
  /// **'وصل هذا الرمز إلى حد الاستخدام.'**
  String get errCouponLimitReached;

  /// No description provided for @cartDiscountCode.
  ///
  /// In ar, this message translates to:
  /// **'الخصم ({code})'**
  String cartDiscountCode(String code);

  /// No description provided for @cartCouponDropped.
  ///
  /// In ar, this message translates to:
  /// **'لم يعد الرمز {code} ينطبق على سلتك، فأُزيل الخصم.'**
  String cartCouponDropped(String code);

  /// No description provided for @cartWeightEach.
  ///
  /// In ar, this message translates to:
  /// **'{weight} للقطعة'**
  String cartWeightEach(String weight);

  /// No description provided for @cartWeightAbout.
  ///
  /// In ar, this message translates to:
  /// **'نحو {weight}'**
  String cartWeightAbout(String weight);

  /// No description provided for @checkoutStep.
  ///
  /// In ar, this message translates to:
  /// **'الخطوة {step} من {total}: {name}'**
  String checkoutStep(int step, int total, String name);

  /// No description provided for @checkoutStepFulfilment.
  ///
  /// In ar, this message translates to:
  /// **'الاستلام واليوم'**
  String get checkoutStepFulfilment;

  /// No description provided for @checkoutDelivery.
  ///
  /// In ar, this message translates to:
  /// **'توصيل للعنوان'**
  String get checkoutDelivery;

  /// No description provided for @checkoutPickup.
  ///
  /// In ar, this message translates to:
  /// **'استلام من المتجر'**
  String get checkoutPickup;

  /// No description provided for @checkoutDeliveryAddress.
  ///
  /// In ar, this message translates to:
  /// **'عنوان التوصيل'**
  String get checkoutDeliveryAddress;

  /// No description provided for @checkoutOutOfCoverage.
  ///
  /// In ar, this message translates to:
  /// **'خارج نطاق التغطية'**
  String get checkoutOutOfCoverage;

  /// No description provided for @checkoutNoCoveredTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا يوجد عنوان داخل التغطية'**
  String get checkoutNoCoveredTitle;

  /// No description provided for @checkoutNoCoveredBody.
  ///
  /// In ar, this message translates to:
  /// **'أضف عنوانًا داخل نطاق التغطية لنوصّل لك، أو اختر الاستلام من المتجر.'**
  String get checkoutNoCoveredBody;

  /// No description provided for @checkoutPickupPlace.
  ///
  /// In ar, this message translates to:
  /// **'موقع الاستلام'**
  String get checkoutPickupPlace;

  /// No description provided for @checkoutPickupHours.
  ///
  /// In ar, this message translates to:
  /// **'الاستلام {window}'**
  String checkoutPickupHours(String window);

  /// No description provided for @checkoutDeliveryDay.
  ///
  /// In ar, this message translates to:
  /// **'يوم التوصيل'**
  String get checkoutDeliveryDay;

  /// No description provided for @checkoutPickupDay.
  ///
  /// In ar, this message translates to:
  /// **'يوم الاستلام'**
  String get checkoutPickupDay;

  /// No description provided for @checkoutCalendar.
  ///
  /// In ar, this message translates to:
  /// **'التقويم'**
  String get checkoutCalendar;

  /// No description provided for @checkoutDeliveryWindow.
  ///
  /// In ar, this message translates to:
  /// **'يصل {window}'**
  String checkoutDeliveryWindow(String window);

  /// No description provided for @checkoutPickupWindow.
  ///
  /// In ar, this message translates to:
  /// **'جاهز للاستلام {window}'**
  String checkoutPickupWindow(String window);

  /// No description provided for @checkoutRiyadhTime.
  ///
  /// In ar, this message translates to:
  /// **'{date} · بتوقيت السعودية'**
  String checkoutRiyadhTime(String date);

  /// No description provided for @checkoutPickAnother.
  ///
  /// In ar, this message translates to:
  /// **'{date} · اختر يومًا آخر متاحًا'**
  String checkoutPickAnother(String date);

  /// No description provided for @checkoutDaysLegend.
  ///
  /// In ar, this message translates to:
  /// **'دليل الأيام'**
  String get checkoutDaysLegend;

  /// No description provided for @checkoutDayClosed.
  ///
  /// In ar, this message translates to:
  /// **'مغلق: عطلة المتجر'**
  String get checkoutDayClosed;

  /// No description provided for @checkoutDayFull.
  ///
  /// In ar, this message translates to:
  /// **'مكتمل: لا توجد سعة'**
  String get checkoutDayFull;

  /// No description provided for @checkoutDayPastCutoff.
  ///
  /// In ar, this message translates to:
  /// **'انتهى وقت الطلب لهذا اليوم'**
  String get checkoutDayPastCutoff;

  /// No description provided for @checkoutDayVendorClosed.
  ///
  /// In ar, this message translates to:
  /// **'مغلق: المتجر لا يعمل في هذا اليوم'**
  String get checkoutDayVendorClosed;

  /// No description provided for @checkoutDayOutsideHorizon.
  ///
  /// In ar, this message translates to:
  /// **'خارج فترة الحجز المتاحة'**
  String get checkoutDayOutsideHorizon;

  /// No description provided for @checkoutDayUnavailable.
  ///
  /// In ar, this message translates to:
  /// **'غير متاح'**
  String get checkoutDayUnavailable;

  /// No description provided for @checkoutDaysErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الأيام المتاحة'**
  String get checkoutDaysErrorTitle;

  /// No description provided for @checkoutDaysErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من الاتصال ثم أعد المحاولة.'**
  String get checkoutDaysErrorBody;

  /// No description provided for @checkoutPausedTitle.
  ///
  /// In ar, this message translates to:
  /// **'الطلبات متوقفة مؤقتًا، سنعود قريبًا'**
  String get checkoutPausedTitle;

  /// No description provided for @checkoutChooseDeliveryDay.
  ///
  /// In ar, this message translates to:
  /// **'اختر يوم التوصيل'**
  String get checkoutChooseDeliveryDay;

  /// No description provided for @checkoutChoosePickupDay.
  ///
  /// In ar, this message translates to:
  /// **'اختر يوم الاستلام'**
  String get checkoutChoosePickupDay;

  /// No description provided for @checkoutConfirmDay.
  ///
  /// In ar, this message translates to:
  /// **'تأكيد اليوم'**
  String get checkoutConfirmDay;

  /// No description provided for @checkoutPreviousMonth.
  ///
  /// In ar, this message translates to:
  /// **'الشهر السابق'**
  String get checkoutPreviousMonth;

  /// No description provided for @checkoutNextMonth.
  ///
  /// In ar, this message translates to:
  /// **'الشهر التالي'**
  String get checkoutNextMonth;

  /// No description provided for @clockAmShort.
  ///
  /// In ar, this message translates to:
  /// **'ص'**
  String get clockAmShort;

  /// No description provided for @clockPmShort.
  ///
  /// In ar, this message translates to:
  /// **'م'**
  String get clockPmShort;

  /// No description provided for @errOrderingPaused.
  ///
  /// In ar, this message translates to:
  /// **'الطلبات متوقفة مؤقتًا، حاول لاحقًا.'**
  String get errOrderingPaused;

  /// No description provided for @errFulfilmentNotSupported.
  ///
  /// In ar, this message translates to:
  /// **'بعض منتجات سلتك لا تتوفر بطريقة الاستلام هذه.'**
  String get errFulfilmentNotSupported;

  /// No description provided for @errAddressNotCovered.
  ///
  /// In ar, this message translates to:
  /// **'هذا العنوان خارج نطاق التوصيل.'**
  String get errAddressNotCovered;

  /// No description provided for @errDayFull.
  ///
  /// In ar, this message translates to:
  /// **'اكتمل هذا اليوم، اختر يومًا آخر.'**
  String get errDayFull;

  /// No description provided for @reviewTitle.
  ///
  /// In ar, this message translates to:
  /// **'الدفع والمراجعة'**
  String get reviewTitle;

  /// No description provided for @reviewItemsFrom.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{منتج واحد من {vendor}} =2{منتجان من {vendor}} few{{count} منتجات من {vendor}} many{{count} منتجًا من {vendor}} other{{count} منتج من {vendor}}}'**
  String reviewItemsFrom(int count, String vendor);

  /// No description provided for @reviewDeliveryTo.
  ///
  /// In ar, this message translates to:
  /// **'توصيل إلى {place}'**
  String reviewDeliveryTo(String place);

  /// No description provided for @reviewPickupFrom.
  ///
  /// In ar, this message translates to:
  /// **'استلام من {place}'**
  String reviewPickupFrom(String place);

  /// No description provided for @reviewPaymentMethod.
  ///
  /// In ar, this message translates to:
  /// **'طريقة الدفع'**
  String get reviewPaymentMethod;

  /// No description provided for @reviewTerms.
  ///
  /// In ar, this message translates to:
  /// **'بتأكيد الطلب فأنت توافق على الشروط والأحكام وسياسة الإلغاء.'**
  String get reviewTerms;

  /// No description provided for @reviewConfirm.
  ///
  /// In ar, this message translates to:
  /// **'تأكيد الطلب'**
  String get reviewConfirm;

  /// No description provided for @payMadaCard.
  ///
  /// In ar, this message translates to:
  /// **'بطاقة مدى'**
  String get payMadaCard;

  /// No description provided for @payMada.
  ///
  /// In ar, this message translates to:
  /// **'مدى'**
  String get payMada;

  /// No description provided for @payCard.
  ///
  /// In ar, this message translates to:
  /// **'بطاقة ائتمانية'**
  String get payCard;

  /// No description provided for @payApplePay.
  ///
  /// In ar, this message translates to:
  /// **'Apple Pay'**
  String get payApplePay;

  /// No description provided for @payWallet.
  ///
  /// In ar, this message translates to:
  /// **'محفظة جزلة'**
  String get payWallet;

  /// No description provided for @payCod.
  ///
  /// In ar, this message translates to:
  /// **'الدفع عند الاستلام'**
  String get payCod;

  /// No description provided for @payEndingIn.
  ///
  /// In ar, this message translates to:
  /// **'تنتهي بـ {last4}'**
  String payEndingIn(String last4);

  /// No description provided for @payReasonWalletInsufficient.
  ///
  /// In ar, this message translates to:
  /// **'الرصيد غير كافٍ'**
  String get payReasonWalletInsufficient;

  /// No description provided for @payReasonUnavailable.
  ///
  /// In ar, this message translates to:
  /// **'غير متاح لهذا الطلب'**
  String get payReasonUnavailable;

  /// No description provided for @errPriceChanged.
  ///
  /// In ar, this message translates to:
  /// **'تغيّرت أسعار بعض المنتجات، راجع سلتك.'**
  String get errPriceChanged;

  /// No description provided for @errItemUnavailable.
  ///
  /// In ar, this message translates to:
  /// **'بعض المنتجات لم تعد متوفرة، راجع سلتك.'**
  String get errItemUnavailable;

  /// No description provided for @errMinOrderNotMet.
  ///
  /// In ar, this message translates to:
  /// **'سلتك أقل من الحد الأدنى للطلب.'**
  String get errMinOrderNotMet;

  /// No description provided for @placedTitle.
  ///
  /// In ar, this message translates to:
  /// **'تم استلام طلبك'**
  String get placedTitle;

  /// No description provided for @placedNumber.
  ///
  /// In ar, this message translates to:
  /// **'رقم الطلب {number}'**
  String placedNumber(String number);

  /// No description provided for @placedFresh.
  ///
  /// In ar, this message translates to:
  /// **'ذبح وتجهيز طازج صباح {weekday}'**
  String placedFresh(String weekday);

  /// No description provided for @placedDateVendor.
  ///
  /// In ar, this message translates to:
  /// **'{date} · بإشراف {vendor}'**
  String placedDateVendor(String date, String vendor);

  /// No description provided for @placedDeliveryWindow.
  ///
  /// In ar, this message translates to:
  /// **'توصيل {window}'**
  String placedDeliveryWindow(String window);

  /// No description provided for @placedPickupWindow.
  ///
  /// In ar, this message translates to:
  /// **'استلام {window}'**
  String placedPickupWindow(String window);

  /// No description provided for @placedTotal.
  ///
  /// In ar, this message translates to:
  /// **'{amount} ر.س شامل الضريبة'**
  String placedTotal(String amount);

  /// No description provided for @placedTrack.
  ///
  /// In ar, this message translates to:
  /// **'تتبع الطلب'**
  String get placedTrack;

  /// No description provided for @placedHome.
  ///
  /// In ar, this message translates to:
  /// **'العودة للرئيسية'**
  String get placedHome;

  /// No description provided for @payFakeTitle.
  ///
  /// In ar, this message translates to:
  /// **'بوابة الدفع التجريبية'**
  String get payFakeTitle;

  /// No description provided for @payFakeBody.
  ///
  /// In ar, this message translates to:
  /// **'تحقق 3DS لمبلغ {amount} ر.س. هذه صفحة المزوّد التجريبي.'**
  String payFakeBody(String amount);

  /// No description provided for @payFakeApprove.
  ///
  /// In ar, this message translates to:
  /// **'موافقة'**
  String get payFakeApprove;

  /// No description provided for @payFakeDecline.
  ///
  /// In ar, this message translates to:
  /// **'رفض'**
  String get payFakeDecline;

  /// No description provided for @payUseWallet.
  ///
  /// In ar, this message translates to:
  /// **'استخدام رصيد المحفظة · {amount} ر.س'**
  String payUseWallet(String amount);

  /// No description provided for @payRemaining.
  ///
  /// In ar, this message translates to:
  /// **'المتبقي {amount} ر.س بطريقة الدفع المختارة'**
  String payRemaining(String amount);

  /// No description provided for @payChooseMethod.
  ///
  /// In ar, this message translates to:
  /// **'اختر طريقة دفع للمتابعة'**
  String get payChooseMethod;

  /// No description provided for @payDeclined.
  ///
  /// In ar, this message translates to:
  /// **'تم رفض الدفع من البنك، جرّب بطاقة أخرى أو وسيلة دفع مختلفة'**
  String get payDeclined;

  /// No description provided for @payNotCompleted.
  ///
  /// In ar, this message translates to:
  /// **'لم يكتمل الدفع، أعد المحاولة أو اختر وسيلة أخرى'**
  String get payNotCompleted;

  /// No description provided for @payExpired.
  ///
  /// In ar, this message translates to:
  /// **'أُلغي الطلب لانتهاء مهلة الدفع (15 دقيقة).'**
  String get payExpired;

  /// No description provided for @payWalletPart.
  ///
  /// In ar, this message translates to:
  /// **'يُدفع {amount} ر.س من رصيد المحفظة.'**
  String payWalletPart(String amount);

  /// No description provided for @payWalletRestored.
  ///
  /// In ar, this message translates to:
  /// **'أُعيد {amount} ر.س إلى محفظتك.'**
  String payWalletRestored(String amount);

  /// No description provided for @placedUnderReview.
  ///
  /// In ar, this message translates to:
  /// **'سنراجع طلبك ونؤكده قريبًا.'**
  String get placedUnderReview;

  /// No description provided for @placedConfirmed.
  ///
  /// In ar, this message translates to:
  /// **'تم تأكيد طلبك.'**
  String get placedConfirmed;

  /// No description provided for @payStillProcessing.
  ///
  /// In ar, this message translates to:
  /// **'لا يزال الدفع قيد المعالجة، سنحدّث حالة طلبك فور وصول النتيجة.'**
  String get payStillProcessing;

  /// No description provided for @payOrderGone.
  ///
  /// In ar, this message translates to:
  /// **'هذا الطلب لم يعد متاحًا.'**
  String get payOrderGone;

  /// No description provided for @payNow.
  ///
  /// In ar, this message translates to:
  /// **'ادفع الحين'**
  String get payNow;

  /// No description provided for @payTimeLeft.
  ///
  /// In ar, this message translates to:
  /// **'باقي {time} عشان تكمّل الدفع، بعدها ينلغي الطلب.'**
  String payTimeLeft(String time);

  /// No description provided for @payConfirming.
  ///
  /// In ar, this message translates to:
  /// **'لسّا نتأكد من دفعتك، تحقق مرة ثانية بعد شوي.'**
  String get payConfirming;

  /// No description provided for @payNoPage.
  ///
  /// In ar, this message translates to:
  /// **'ما قدرنا نفتح صفحة الدفع، جرّب مرة ثانية.'**
  String get payNoPage;

  /// No description provided for @payInProgressOther.
  ///
  /// In ar, this message translates to:
  /// **'عندك دفعة مفتوحة بطريقة ثانية، كمّلها أو انتظر لين تنتهي.'**
  String get payInProgressOther;

  /// No description provided for @payOrderAgain.
  ///
  /// In ar, this message translates to:
  /// **'اطلب من جديد'**
  String get payOrderAgain;

  /// No description provided for @ordersAll.
  ///
  /// In ar, this message translates to:
  /// **'الكل'**
  String get ordersAll;

  /// No description provided for @ordersCurrent.
  ///
  /// In ar, this message translates to:
  /// **'الجارية'**
  String get ordersCurrent;

  /// No description provided for @ordersPast.
  ///
  /// In ar, this message translates to:
  /// **'المكتملة'**
  String get ordersPast;

  /// No description provided for @ordersNumber.
  ///
  /// In ar, this message translates to:
  /// **'طلب {number}'**
  String ordersNumber(String number);

  /// No description provided for @ordersToday.
  ///
  /// In ar, this message translates to:
  /// **'اليوم'**
  String get ordersToday;

  /// No description provided for @ordersTodayAt.
  ///
  /// In ar, this message translates to:
  /// **'اليوم، {time}'**
  String ordersTodayAt(String time);

  /// No description provided for @ordersEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد طلبات بعد'**
  String get ordersEmptyTitle;

  /// No description provided for @ordersEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'طلباتك السابقة والحالية ستظهر هنا.'**
  String get ordersEmptyBody;

  /// No description provided for @ordersEmptyAction.
  ///
  /// In ar, this message translates to:
  /// **'ابدأ أول طلب'**
  String get ordersEmptyAction;

  /// No description provided for @ordersErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الطلبات'**
  String get ordersErrorTitle;

  /// No description provided for @ordersErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من اتصالك ثم حاول مرة أخرى.'**
  String get ordersErrorBody;

  /// No description provided for @ordersSignInTitle.
  ///
  /// In ar, this message translates to:
  /// **'سجّل دخولك لعرض الطلبات'**
  String get ordersSignInTitle;

  /// No description provided for @ordersSignInBody.
  ///
  /// In ar, this message translates to:
  /// **'طلباتك محفوظة في حسابك. سجّل الدخول لمتابعتها.'**
  String get ordersSignInBody;

  /// No description provided for @orderDetailTitle.
  ///
  /// In ar, this message translates to:
  /// **'تفاصيل الطلب'**
  String get orderDetailTitle;

  /// No description provided for @orderErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الطلب'**
  String get orderErrorTitle;

  /// No description provided for @orderDeniedTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا يمكنك عرض هذا الطلب'**
  String get orderDeniedTitle;

  /// No description provided for @orderDeniedBody.
  ///
  /// In ar, this message translates to:
  /// **'هذا الطلب مرتبط بحساب آخر.'**
  String get orderDeniedBody;

  /// No description provided for @orderLineDelivery.
  ///
  /// In ar, this message translates to:
  /// **'{vendor} · توصيل {day}، {window}، إلى {place}'**
  String orderLineDelivery(String vendor, String day, String window, String place);

  /// No description provided for @orderLinePickup.
  ///
  /// In ar, this message translates to:
  /// **'{vendor} · استلام {day}، {window}، من {place}'**
  String orderLinePickup(String vendor, String day, String window, String place);

  /// No description provided for @orderStatusTitle.
  ///
  /// In ar, this message translates to:
  /// **'حالة الطلب'**
  String get orderStatusTitle;

  /// No description provided for @orderTrackingTitle.
  ///
  /// In ar, this message translates to:
  /// **'تتبع التوصيل'**
  String get orderTrackingTitle;

  /// No description provided for @orderTrackingNotStarted.
  ///
  /// In ar, this message translates to:
  /// **'لم يبدأ التوصيل بعد'**
  String get orderTrackingNotStarted;

  /// No description provided for @orderTrackingNotStartedBody.
  ///
  /// In ar, this message translates to:
  /// **'سيُعيّن مندوب التوصيل ويصلك إشعار فور خروج الطلب.'**
  String get orderTrackingNotStartedBody;

  /// No description provided for @orderFreshnessTitle.
  ///
  /// In ar, this message translates to:
  /// **'شهادة الطزاجة'**
  String get orderFreshnessTitle;

  /// No description provided for @orderFreshnessWaiting.
  ///
  /// In ar, this message translates to:
  /// **'بانتظار الذبح والتجهيز'**
  String get orderFreshnessWaiting;

  /// No description provided for @orderFreshnessWaitingBody.
  ///
  /// In ar, this message translates to:
  /// **'ستظهر هنا صور الذبح ووقته فور رفعها من المتجر.'**
  String get orderFreshnessWaitingBody;

  /// No description provided for @orderItems.
  ///
  /// In ar, this message translates to:
  /// **'المنتجات'**
  String get orderItems;

  /// No description provided for @orderPayment.
  ///
  /// In ar, this message translates to:
  /// **'الدفع'**
  String get orderPayment;

  /// No description provided for @orderPaid.
  ///
  /// In ar, this message translates to:
  /// **'مدفوع'**
  String get orderPaid;

  /// No description provided for @orderAwaitingPayment.
  ///
  /// In ar, this message translates to:
  /// **'بانتظار الدفع'**
  String get orderAwaitingPayment;

  /// No description provided for @orderServiceFee.
  ///
  /// In ar, this message translates to:
  /// **'الخدمات (ذبح وتقطيع وتغليف)'**
  String get orderServiceFee;

  /// No description provided for @orderPaidSoFar.
  ///
  /// In ar, this message translates to:
  /// **'المدفوع {amount} ر.س'**
  String orderPaidSoFar(String amount);

  /// No description provided for @orderCashToCollect.
  ///
  /// In ar, this message translates to:
  /// **'يُدفع {amount} ر.س نقدًا عند الاستلام.'**
  String orderCashToCollect(String amount);

  /// No description provided for @orderPayNow.
  ///
  /// In ar, this message translates to:
  /// **'إكمال الدفع'**
  String get orderPayNow;

  /// No description provided for @orderNotes.
  ///
  /// In ar, this message translates to:
  /// **'ملاحظات: {notes}'**
  String orderNotes(String notes);

  /// No description provided for @orderDeliveryAddress.
  ///
  /// In ar, this message translates to:
  /// **'عنوان التوصيل'**
  String get orderDeliveryAddress;

  /// No description provided for @orderDriverNotes.
  ///
  /// In ar, this message translates to:
  /// **'ملاحظات للسائق: {notes}'**
  String orderDriverNotes(String notes);

  /// No description provided for @orderMapsFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر فتح الخرائط.'**
  String get orderMapsFailed;

  /// No description provided for @stepReceived.
  ///
  /// In ar, this message translates to:
  /// **'تم استلام الطلب'**
  String get stepReceived;

  /// No description provided for @stepPreparing.
  ///
  /// In ar, this message translates to:
  /// **'الذبح والتجهيز'**
  String get stepPreparing;

  /// No description provided for @stepReadyDelivery.
  ///
  /// In ar, this message translates to:
  /// **'جاهز للتوصيل'**
  String get stepReadyDelivery;

  /// No description provided for @stepReadyPickup.
  ///
  /// In ar, this message translates to:
  /// **'جاهز للاستلام'**
  String get stepReadyPickup;

  /// No description provided for @stepOnTheWay.
  ///
  /// In ar, this message translates to:
  /// **'في الطريق إليك'**
  String get stepOnTheWay;

  /// No description provided for @stepDelivered.
  ///
  /// In ar, this message translates to:
  /// **'تم التسليم'**
  String get stepDelivered;

  /// No description provided for @stepCollected.
  ///
  /// In ar, this message translates to:
  /// **'تم الاستلام'**
  String get stepCollected;

  /// No description provided for @statusPendingPayment.
  ///
  /// In ar, this message translates to:
  /// **'بانتظار الدفع'**
  String get statusPendingPayment;

  /// No description provided for @statusNew.
  ///
  /// In ar, this message translates to:
  /// **'بانتظار التأكيد'**
  String get statusNew;

  /// No description provided for @statusConfirmed.
  ///
  /// In ar, this message translates to:
  /// **'مؤكد'**
  String get statusConfirmed;

  /// No description provided for @statusPreparing.
  ///
  /// In ar, this message translates to:
  /// **'قيد التجهيز'**
  String get statusPreparing;

  /// No description provided for @statusReady.
  ///
  /// In ar, this message translates to:
  /// **'جاهز'**
  String get statusReady;

  /// No description provided for @statusOnTheWay.
  ///
  /// In ar, this message translates to:
  /// **'في الطريق'**
  String get statusOnTheWay;

  /// No description provided for @statusDelivered.
  ///
  /// In ar, this message translates to:
  /// **'تم التسليم'**
  String get statusDelivered;

  /// No description provided for @statusCollected.
  ///
  /// In ar, this message translates to:
  /// **'تم الاستلام'**
  String get statusCollected;

  /// No description provided for @statusCancelled.
  ///
  /// In ar, this message translates to:
  /// **'ملغي'**
  String get statusCancelled;

  /// No description provided for @statusDeliveryFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر التوصيل'**
  String get statusDeliveryFailed;

  /// No description provided for @statusReturned.
  ///
  /// In ar, this message translates to:
  /// **'مرتجع'**
  String get statusReturned;

  /// No description provided for @checkoutCallStore.
  ///
  /// In ar, this message translates to:
  /// **'اتصال بالمتجر'**
  String get checkoutCallStore;

  /// No description provided for @checkoutDirections.
  ///
  /// In ar, this message translates to:
  /// **'الاتجاهات'**
  String get checkoutDirections;

  /// No description provided for @errDayNotAvailable.
  ///
  /// In ar, this message translates to:
  /// **'هذا اليوم لم يعد متاحًا، اختر يومًا آخر.'**
  String get errDayNotAvailable;

  /// No description provided for @errFulfilmentRequired.
  ///
  /// In ar, this message translates to:
  /// **'اختر طريقة الاستلام واليوم أولًا.'**
  String get errFulfilmentRequired;

  /// No description provided for @errCartEmpty.
  ///
  /// In ar, this message translates to:
  /// **'سلتك فارغة.'**
  String get errCartEmpty;

  /// No description provided for @errWalletInsufficient.
  ///
  /// In ar, this message translates to:
  /// **'رصيد محفظتك لم يعد يكفي، اختر طريقة الدفع من جديد.'**
  String get errWalletInsufficient;

  /// No description provided for @errOrderNotPayable.
  ///
  /// In ar, this message translates to:
  /// **'هذا الطلب لم يعد بانتظار الدفع.'**
  String get errOrderNotPayable;

  /// No description provided for @errPaymentInProgress.
  ///
  /// In ar, this message translates to:
  /// **'هناك عملية دفع لم تنتهِ بعد لهذا الطلب.'**
  String get errPaymentInProgress;

  /// No description provided for @payCheckStatus.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من حالة الدفع'**
  String get payCheckStatus;

  /// No description provided for @payCancelPage.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء الدفع'**
  String get payCancelPage;

  /// No description provided for @payPageErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر فتح صفحة الدفع'**
  String get payPageErrorTitle;

  /// No description provided for @payPageErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من اتصالك ثم أعد المحاولة.'**
  String get payPageErrorBody;

  /// No description provided for @payPageClose.
  ///
  /// In ar, this message translates to:
  /// **'إغلاق'**
  String get payPageClose;

  /// No description provided for @payContinue.
  ///
  /// In ar, this message translates to:
  /// **'متابعة الدفع'**
  String get payContinue;

  /// No description provided for @orderLineDeliveryDay.
  ///
  /// In ar, this message translates to:
  /// **'{vendor} · توصيل {day} إلى {place}'**
  String orderLineDeliveryDay(String vendor, String day, String place);

  /// No description provided for @orderLinePickupDay.
  ///
  /// In ar, this message translates to:
  /// **'{vendor} · استلام {day} من {place}'**
  String orderLinePickupDay(String vendor, String day, String place);

  /// No description provided for @errPaymentMethodNotAvailable.
  ///
  /// In ar, this message translates to:
  /// **'طريقة الدفع هذه غير متاحة لطلبك، اختر طريقة أخرى.'**
  String get errPaymentMethodNotAvailable;

  /// No description provided for @errProfileIncomplete.
  ///
  /// In ar, this message translates to:
  /// **'أضف اسمك إلى حسابك أولًا.'**
  String get errProfileIncomplete;

  /// No description provided for @homePromoDeliveryTitle.
  ///
  /// In ar, this message translates to:
  /// **'توصيل في يومك'**
  String get homePromoDeliveryTitle;

  /// No description provided for @homePromoDeliveryBody.
  ///
  /// In ar, this message translates to:
  /// **'اختر يوم التوصيل، ونوصل طلبك طازجًا إلى بابك.'**
  String get homePromoDeliveryBody;

  /// No description provided for @homePromoFreshTitle.
  ///
  /// In ar, this message translates to:
  /// **'طازج يوم الذبح'**
  String get homePromoFreshTitle;

  /// No description provided for @homePromoFreshBody.
  ///
  /// In ar, this message translates to:
  /// **'ذبائح ولحوم تُجهَّز في يومها لدى متاجر موثّقة.'**
  String get homePromoFreshBody;

  /// No description provided for @homePromoStoresTitle.
  ///
  /// In ar, this message translates to:
  /// **'أفضل الملاحم في مكان واحد'**
  String get homePromoStoresTitle;

  /// No description provided for @homePromoStoresBody.
  ///
  /// In ar, this message translates to:
  /// **'قارن بين المتاجر واطلب من الأقرب لك.'**
  String get homePromoStoresBody;

  /// No description provided for @homePromoTag.
  ///
  /// In ar, this message translates to:
  /// **'جزلة'**
  String get homePromoTag;

  /// No description provided for @homeStoreOpenShop.
  ///
  /// In ar, this message translates to:
  /// **'زيارة المتجر'**
  String get homeStoreOpenShop;

  /// No description provided for @locServedCities.
  ///
  /// In ar, this message translates to:
  /// **'المدن التي نخدمها'**
  String get locServedCities;

  /// No description provided for @storiesTitle.
  ///
  /// In ar, this message translates to:
  /// **'قصص الاستلام'**
  String get storiesTitle;

  /// No description provided for @storiesNotice.
  ///
  /// In ar, this message translates to:
  /// **'شارك صورة طلبك بعد استلامه، ودع غيرك يستلهم منها طبخته القادمة.'**
  String get storiesNotice;

  /// No description provided for @storiesEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد قصص بعد'**
  String get storiesEmptyTitle;

  /// No description provided for @storiesEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'عندما يشارك العملاء صور طلباتهم ستظهر هنا.'**
  String get storiesEmptyBody;

  /// No description provided for @storiesErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل القصص'**
  String get storiesErrorTitle;

  /// No description provided for @storiesErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من اتصالك ثم حاول مرة أخرى.'**
  String get storiesErrorBody;

  /// No description provided for @storiesClose.
  ///
  /// In ar, this message translates to:
  /// **'إغلاق'**
  String get storiesClose;

  /// No description provided for @storyOrderLabel.
  ///
  /// In ar, this message translates to:
  /// **'طلب #{number}'**
  String storyOrderLabel(String number);

  /// No description provided for @storyChipFresh.
  ///
  /// In ar, this message translates to:
  /// **'طازج من جزلة'**
  String get storyChipFresh;

  /// No description provided for @storyChipToday.
  ///
  /// In ar, this message translates to:
  /// **'ذُبح اليوم'**
  String get storyChipToday;

  /// No description provided for @storyChipFriday.
  ///
  /// In ar, this message translates to:
  /// **'عزيمة الجمعة'**
  String get storyChipFriday;

  /// No description provided for @storyFromGallery.
  ///
  /// In ar, this message translates to:
  /// **'اختر من المعرض'**
  String get storyFromGallery;

  /// No description provided for @storyTakePhoto.
  ///
  /// In ar, this message translates to:
  /// **'التقط صورة'**
  String get storyTakePhoto;

  /// No description provided for @storyRecordVideo.
  ///
  /// In ar, this message translates to:
  /// **'صوّر فيديو حتى 30 ثانية'**
  String get storyRecordVideo;

  /// No description provided for @storyCaptureHint.
  ///
  /// In ar, this message translates to:
  /// **'صوّر طبقك أو طلبك كما وصلك'**
  String get storyCaptureHint;

  /// No description provided for @storyPublish.
  ///
  /// In ar, this message translates to:
  /// **'انشر قصتك'**
  String get storyPublish;

  /// No description provided for @storyPickFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر فتح الكاميرا أو المعرض.'**
  String get storyPickFailed;

  /// No description provided for @storyVideoTooLong.
  ///
  /// In ar, this message translates to:
  /// **'الفيديو أطول من 30 ثانية. اختر مقطعًا أقصر.'**
  String get storyVideoTooLong;

  /// No description provided for @storyVideoType.
  ///
  /// In ar, this message translates to:
  /// **'نوع الفيديو غير مدعوم. اختر فيديو MP4 أو MOV.'**
  String get storyVideoType;

  /// No description provided for @storyFileTooBig.
  ///
  /// In ar, this message translates to:
  /// **'حجم الملف أكبر من 30 ميجابايت.'**
  String get storyFileTooBig;

  /// No description provided for @storyAlreadyPosted.
  ///
  /// In ar, this message translates to:
  /// **'شاركت قصة هذا الطلب من قبل.'**
  String get storyAlreadyPosted;

  /// No description provided for @storyOrderNotDelivered.
  ///
  /// In ar, this message translates to:
  /// **'يمكنك مشاركة قصتك بعد استلام الطلب.'**
  String get storyOrderNotDelivered;

  /// No description provided for @storyPostFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر نشر القصة، حاول مرة أخرى.'**
  String get storyPostFailed;

  /// No description provided for @storyPointsOnPublish.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{+نقطة واحدة} =2{+نقطتين} few{+{count} نقاط} other{+{count} نقطة}} عند النشر'**
  String storyPointsOnPublish(int count);

  /// No description provided for @storyPostedTitle.
  ///
  /// In ar, this message translates to:
  /// **'نُشرت قصتك!'**
  String get storyPostedTitle;

  /// No description provided for @storyPostedBody.
  ///
  /// In ar, this message translates to:
  /// **'تظهر الآن في قصص جزلة لكل العملاء'**
  String get storyPostedBody;

  /// No description provided for @storySentTitle.
  ///
  /// In ar, this message translates to:
  /// **'أُرسلت قصتك!'**
  String get storySentTitle;

  /// No description provided for @storySentBody.
  ///
  /// In ar, this message translates to:
  /// **'تظهر في قصص جزلة لكل العملاء بعد مراجعتها'**
  String get storySentBody;

  /// No description provided for @storySeeStories.
  ///
  /// In ar, this message translates to:
  /// **'شاهد القصص'**
  String get storySeeStories;

  /// No description provided for @orderShareStory.
  ///
  /// In ar, this message translates to:
  /// **'شارك قصتك'**
  String get orderShareStory;

  /// No description provided for @storyVisitStore.
  ///
  /// In ar, this message translates to:
  /// **'زيارة المتجر'**
  String get storyVisitStore;

  /// No description provided for @storyViewProduct.
  ///
  /// In ar, this message translates to:
  /// **'عرض المنتج'**
  String get storyViewProduct;

  /// No description provided for @storyVideoSoon.
  ///
  /// In ar, this message translates to:
  /// **'فيديو: يُعرض في التحديث القادم'**
  String get storyVideoSoon;

  /// No description provided for @relativeYesterday.
  ///
  /// In ar, this message translates to:
  /// **'أمس'**
  String get relativeYesterday;

  /// No description provided for @storyAgoMinutes.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =0{الآن} =1{قبل دقيقة} =2{قبل دقيقتين} few{قبل {count} دقائق} other{قبل {count} دقيقة}}'**
  String storyAgoMinutes(int count);

  /// No description provided for @storyAgoHours.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{قبل ساعة} =2{قبل ساعتين} few{قبل {count} ساعات} other{قبل {count} ساعة}}'**
  String storyAgoHours(int count);

  /// No description provided for @storyAgoDays.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{قبل يوم} =2{قبل يومين} few{قبل {count} أيام} other{قبل {count} يومًا}}'**
  String storyAgoDays(int count);

  /// No description provided for @storyOf.
  ///
  /// In ar, this message translates to:
  /// **'قصة {author}، {index} من {count}'**
  String storyOf(String author, int index, int count);

  /// No description provided for @ordersItemsMore.
  ///
  /// In ar, this message translates to:
  /// **'{names} و{count} أخرى'**
  String ordersItemsMore(String names, int count);

  /// No description provided for @notificationsReadAll.
  ///
  /// In ar, this message translates to:
  /// **'تحديد الكل كمقروء'**
  String get notificationsReadAll;

  /// No description provided for @notificationsEmpty.
  ///
  /// In ar, this message translates to:
  /// **'ما عندك إشعارات للحين'**
  String get notificationsEmpty;

  /// No description provided for @notificationsEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'تحديثات طلباتك بتوصلك هنا.'**
  String get notificationsEmptyBody;

  /// No description provided for @notificationsError.
  ///
  /// In ar, this message translates to:
  /// **'ما قدرنا نحمّل الإشعارات. حاول مرة ثانية.'**
  String get notificationsError;

  /// No description provided for @notificationsUnread.
  ///
  /// In ar, this message translates to:
  /// **'غير مقروء'**
  String get notificationsUnread;

  /// No description provided for @notificationsMore.
  ///
  /// In ar, this message translates to:
  /// **'عرض المزيد'**
  String get notificationsMore;

  /// No description provided for @trackingPickedUp.
  ///
  /// In ar, this message translates to:
  /// **'استلم المندوب الطلب'**
  String get trackingPickedUp;

  /// No description provided for @trackingCallCourier.
  ///
  /// In ar, this message translates to:
  /// **'اتصل بالمندوب'**
  String get trackingCallCourier;

  /// No description provided for @trackingOpen.
  ///
  /// In ar, this message translates to:
  /// **'تتبع الشحنة'**
  String get trackingOpen;

  /// No description provided for @trackingOpenFailed.
  ///
  /// In ar, this message translates to:
  /// **'ما قدرنا نفتح الرابط. حاول مرة ثانية.'**
  String get trackingOpenFailed;

  /// No description provided for @freshnessMediaError.
  ///
  /// In ar, this message translates to:
  /// **'ما قدرنا نعرض المقطع أو الصورة.'**
  String get freshnessMediaError;

  /// No description provided for @freshnessViewPhoto.
  ///
  /// In ar, this message translates to:
  /// **'عرض صورة شهادة الطزاجة'**
  String get freshnessViewPhoto;

  /// No description provided for @freshnessSlaughteredAt.
  ///
  /// In ar, this message translates to:
  /// **'وقت الذبح: {time}'**
  String freshnessSlaughteredAt(Object time);

  /// No description provided for @freshnessVet.
  ///
  /// In ar, this message translates to:
  /// **'الطبيب البيطري: {name}'**
  String freshnessVet(Object name);

  /// No description provided for @freshnessVideo.
  ///
  /// In ar, this message translates to:
  /// **'مقطع توثيق الذبح'**
  String get freshnessVideo;

  /// No description provided for @otpDevCodeTitle.
  ///
  /// In ar, this message translates to:
  /// **'رمز التحقق'**
  String get otpDevCodeTitle;

  /// No description provided for @otpDevCodeCopy.
  ///
  /// In ar, this message translates to:
  /// **'نسخ'**
  String get otpDevCodeCopy;

  /// No description provided for @otpDevCodeCopied.
  ///
  /// In ar, this message translates to:
  /// **'تم النسخ'**
  String get otpDevCodeCopied;

  /// No description provided for @otpDevCodeUse.
  ///
  /// In ar, this message translates to:
  /// **'استخدام هذا الرمز'**
  String get otpDevCodeUse;

  /// No description provided for @cartClear.
  ///
  /// In ar, this message translates to:
  /// **'إفراغ السلة'**
  String get cartClear;

  /// No description provided for @cartClearTitle.
  ///
  /// In ar, this message translates to:
  /// **'إفراغ السلة؟'**
  String get cartClearTitle;

  /// No description provided for @cartClearBody.
  ///
  /// In ar, this message translates to:
  /// **'سيتم حذف جميع المنتجات من سلتك.'**
  String get cartClearBody;

  /// No description provided for @cartClearConfirm.
  ///
  /// In ar, this message translates to:
  /// **'إفراغ'**
  String get cartClearConfirm;

  /// No description provided for @notificationsSignInTitle.
  ///
  /// In ar, this message translates to:
  /// **'سجّل دخولك لعرض إشعاراتك'**
  String get notificationsSignInTitle;

  /// No description provided for @notificationsSignInBody.
  ///
  /// In ar, this message translates to:
  /// **'تحديثات طلباتك وعروضك ستظهر هنا بعد تسجيل الدخول.'**
  String get notificationsSignInBody;

  /// No description provided for @walletTitle.
  ///
  /// In ar, this message translates to:
  /// **'محفظتي'**
  String get walletTitle;

  /// No description provided for @menuWallet.
  ///
  /// In ar, this message translates to:
  /// **'المحفظة'**
  String get menuWallet;

  /// No description provided for @walletBalance.
  ///
  /// In ar, this message translates to:
  /// **'الرصيد المتاح'**
  String get walletBalance;

  /// No description provided for @walletBalanceHint.
  ///
  /// In ar, this message translates to:
  /// **'يُستخدم رصيدك عند الدفع في طلبك القادم.'**
  String get walletBalanceHint;

  /// No description provided for @walletHistory.
  ///
  /// In ar, this message translates to:
  /// **'سجل الحركات'**
  String get walletHistory;

  /// No description provided for @walletKindAdminCredit.
  ///
  /// In ar, this message translates to:
  /// **'إضافة من جزلة'**
  String get walletKindAdminCredit;

  /// No description provided for @walletKindAdminDebit.
  ///
  /// In ar, this message translates to:
  /// **'خصم من جزلة'**
  String get walletKindAdminDebit;

  /// No description provided for @walletKindOrderPayment.
  ///
  /// In ar, this message translates to:
  /// **'دفع طلب'**
  String get walletKindOrderPayment;

  /// No description provided for @walletKindPaymentRestored.
  ///
  /// In ar, this message translates to:
  /// **'إرجاع دفعة لم تكتمل'**
  String get walletKindPaymentRestored;

  /// No description provided for @walletKindOrderRefund.
  ///
  /// In ar, this message translates to:
  /// **'استرداد طلب'**
  String get walletKindOrderRefund;

  /// No description provided for @walletKindCharityPayment.
  ///
  /// In ar, this message translates to:
  /// **'سهم الخير'**
  String get walletKindCharityPayment;

  /// No description provided for @walletKindVisitPayment.
  ///
  /// In ar, this message translates to:
  /// **'دفع رسوم زيارة'**
  String get walletKindVisitPayment;

  /// No description provided for @walletKindVisitRefund.
  ///
  /// In ar, this message translates to:
  /// **'استرداد رسوم زيارة'**
  String get walletKindVisitRefund;

  /// No description provided for @walletKindAnimalDeposit.
  ///
  /// In ar, this message translates to:
  /// **'دفع عربون حيوان'**
  String get walletKindAnimalDeposit;

  /// No description provided for @walletKindAnimalDepositRefund.
  ///
  /// In ar, this message translates to:
  /// **'استرداد عربون حيوان'**
  String get walletKindAnimalDepositRefund;

  /// No description provided for @walletKindOther.
  ///
  /// In ar, this message translates to:
  /// **'حركة'**
  String get walletKindOther;

  /// No description provided for @walletViewOrder.
  ///
  /// In ar, this message translates to:
  /// **'عرض الطلب'**
  String get walletViewOrder;

  /// No description provided for @walletEmpty.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد حركات بعد'**
  String get walletEmpty;

  /// No description provided for @walletEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'ستظهر هنا المبالغ المستردة والتعويضات وما تدفعه من المحفظة.'**
  String get walletEmptyBody;

  /// No description provided for @walletError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل المحفظة'**
  String get walletError;

  /// No description provided for @walletMore.
  ///
  /// In ar, this message translates to:
  /// **'عرض المزيد'**
  String get walletMore;

  /// No description provided for @cancelTitle.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء الطلب'**
  String get cancelTitle;

  /// No description provided for @cancelReasonTitle.
  ///
  /// In ar, this message translates to:
  /// **'لماذا تريد إلغاء الطلب؟'**
  String get cancelReasonTitle;

  /// No description provided for @cancelReasonChangedMind.
  ///
  /// In ar, this message translates to:
  /// **'غيّرت رأيي'**
  String get cancelReasonChangedMind;

  /// No description provided for @cancelReasonChangeAddress.
  ///
  /// In ar, this message translates to:
  /// **'أريد تعديل العنوان أو موعد التوصيل'**
  String get cancelReasonChangeAddress;

  /// No description provided for @cancelReasonBetterPrice.
  ///
  /// In ar, this message translates to:
  /// **'وجدت سعرًا أفضل'**
  String get cancelReasonBetterPrice;

  /// No description provided for @cancelReasonDelay.
  ///
  /// In ar, this message translates to:
  /// **'تأخر تجهيز الطلب'**
  String get cancelReasonDelay;

  /// No description provided for @cancelReasonOther.
  ///
  /// In ar, this message translates to:
  /// **'سبب آخر'**
  String get cancelReasonOther;

  /// No description provided for @cancelOtherHint.
  ///
  /// In ar, this message translates to:
  /// **'اكتب السبب (اختياري)'**
  String get cancelOtherHint;

  /// No description provided for @cancelContinue.
  ///
  /// In ar, this message translates to:
  /// **'متابعة'**
  String get cancelContinue;

  /// No description provided for @cancelRefundTitle.
  ///
  /// In ar, this message translates to:
  /// **'كيف تريد استرداد المبلغ؟'**
  String get cancelRefundTitle;

  /// No description provided for @cancelRefundBody.
  ///
  /// In ar, this message translates to:
  /// **'اختر وجهة المبلغ المسترد، {amount}.'**
  String cancelRefundBody(String amount);

  /// No description provided for @cancelNothingToRefund.
  ///
  /// In ar, this message translates to:
  /// **'لم تدفع شيئًا بعد، فلا يوجد مبلغ للاسترداد.'**
  String get cancelNothingToRefund;

  /// No description provided for @cancelToWallet.
  ///
  /// In ar, this message translates to:
  /// **'إلى محفظة جزلة'**
  String get cancelToWallet;

  /// No description provided for @cancelToWalletBody.
  ///
  /// In ar, this message translates to:
  /// **'فوري، وتستخدمه في طلبك القادم'**
  String get cancelToWalletBody;

  /// No description provided for @cancelToCard.
  ///
  /// In ar, this message translates to:
  /// **'إلى بطاقة مدى المنتهية بـ {last4}'**
  String cancelToCard(String last4);

  /// No description provided for @cancelToOriginal.
  ///
  /// In ar, this message translates to:
  /// **'إلى وسيلة الدفع الأصلية'**
  String get cancelToOriginal;

  /// No description provided for @cancelToCardBody.
  ///
  /// In ar, this message translates to:
  /// **'من 3 إلى 5 أيام عمل'**
  String get cancelToCardBody;

  /// No description provided for @cancelItems.
  ///
  /// In ar, this message translates to:
  /// **'المنتجات'**
  String get cancelItems;

  /// No description provided for @cancelDelivery.
  ///
  /// In ar, this message translates to:
  /// **'التوصيل'**
  String get cancelDelivery;

  /// No description provided for @cancelFee.
  ///
  /// In ar, this message translates to:
  /// **'رسوم الإلغاء'**
  String get cancelFee;

  /// No description provided for @cancelRefundTotal.
  ///
  /// In ar, this message translates to:
  /// **'المبلغ المسترد'**
  String get cancelRefundTotal;

  /// No description provided for @cancelConfirm.
  ///
  /// In ar, this message translates to:
  /// **'تأكيد الإلغاء'**
  String get cancelConfirm;

  /// No description provided for @cancelFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر إلغاء الطلب، حاول مرة أخرى.'**
  String get cancelFailed;

  /// No description provided for @cancelQuoteError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر حساب المبلغ المسترد'**
  String get cancelQuoteError;

  /// No description provided for @cancelNotAllowedTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا يمكن إلغاء الطلب الآن'**
  String get cancelNotAllowedTitle;

  /// No description provided for @cancelNotAllowedBody.
  ///
  /// In ar, this message translates to:
  /// **'بدأ تجهيز طلبك. تواصل مع خدمة العملاء إن احتجت المساعدة.'**
  String get cancelNotAllowedBody;

  /// No description provided for @cancelBackToOrder.
  ///
  /// In ar, this message translates to:
  /// **'العودة إلى الطلب'**
  String get cancelBackToOrder;

  /// No description provided for @cancelDoneTitle.
  ///
  /// In ar, this message translates to:
  /// **'تم إلغاء الطلب'**
  String get cancelDoneTitle;

  /// No description provided for @cancelDoneWallet.
  ///
  /// In ar, this message translates to:
  /// **'سيصل {amount} إلى محفظة جزلة خلال دقائق، وسنرسل لك تأكيدًا بالإشعار.'**
  String cancelDoneWallet(String amount);

  /// No description provided for @cancelDoneCard.
  ///
  /// In ar, this message translates to:
  /// **'سيصل {amount} إلى بطاقتك خلال 3 إلى 5 أيام عمل، وسنرسل لك تأكيدًا بالإشعار.'**
  String cancelDoneCard(String amount);

  /// No description provided for @cancelDoneNoRefund.
  ///
  /// In ar, this message translates to:
  /// **'ألغينا طلبك، وسنرسل لك تأكيدًا بالإشعار.'**
  String get cancelDoneNoRefund;

  /// No description provided for @cancelBackToOrders.
  ///
  /// In ar, this message translates to:
  /// **'العودة إلى الطلبات'**
  String get cancelBackToOrders;

  /// No description provided for @orderCancel.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء الطلب'**
  String get orderCancel;

  /// No description provided for @orderContactSupport.
  ///
  /// In ar, this message translates to:
  /// **'تواصل مع الدعم'**
  String get orderContactSupport;

  /// No description provided for @complaintNewTitle.
  ///
  /// In ar, this message translates to:
  /// **'الإبلاغ عن مشكلة'**
  String get complaintNewTitle;

  /// No description provided for @orderReportProblem.
  ///
  /// In ar, this message translates to:
  /// **'الإبلاغ عن مشكلة'**
  String get orderReportProblem;

  /// No description provided for @complaintTypeQuality.
  ///
  /// In ar, this message translates to:
  /// **'جودة المنتج'**
  String get complaintTypeQuality;

  /// No description provided for @complaintTypeMissing.
  ///
  /// In ar, this message translates to:
  /// **'نقص في الطلب'**
  String get complaintTypeMissing;

  /// No description provided for @complaintTypeLate.
  ///
  /// In ar, this message translates to:
  /// **'تأخر التوصيل'**
  String get complaintTypeLate;

  /// No description provided for @complaintTypeOther.
  ///
  /// In ar, this message translates to:
  /// **'مشكلة أخرى'**
  String get complaintTypeOther;

  /// No description provided for @complaintDescription.
  ///
  /// In ar, this message translates to:
  /// **'وصف المشكلة'**
  String get complaintDescription;

  /// No description provided for @complaintDescriptionHint.
  ///
  /// In ar, this message translates to:
  /// **'اكتب هنا'**
  String get complaintDescriptionHint;

  /// No description provided for @complaintPhotos.
  ///
  /// In ar, this message translates to:
  /// **'أرفق صور المنتج (حتى {count} صور)'**
  String complaintPhotos(int count);

  /// No description provided for @complaintAddPhoto.
  ///
  /// In ar, this message translates to:
  /// **'إضافة صورة'**
  String get complaintAddPhoto;

  /// No description provided for @complaintRemovePhoto.
  ///
  /// In ar, this message translates to:
  /// **'حذف الصورة'**
  String get complaintRemovePhoto;

  /// No description provided for @complaintFromCamera.
  ///
  /// In ar, this message translates to:
  /// **'التقاط صورة'**
  String get complaintFromCamera;

  /// No description provided for @complaintFromGallery.
  ///
  /// In ar, this message translates to:
  /// **'اختيار من الصور'**
  String get complaintFromGallery;

  /// No description provided for @complaintPhotoFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر إضافة الصورة. تأكد من السماح بالوصول إلى الكاميرا أو الصور.'**
  String get complaintPhotoFailed;

  /// No description provided for @complaintSend.
  ///
  /// In ar, this message translates to:
  /// **'إرسال الشكوى'**
  String get complaintSend;

  /// No description provided for @complaintSendFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر إرسال الشكوى، حاول مرة أخرى.'**
  String get complaintSendFailed;

  /// No description provided for @complaintNotAllowedTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا يمكن تقديم شكوى على هذا الطلب'**
  String get complaintNotAllowedTitle;

  /// No description provided for @complaintNotAllowedBody.
  ///
  /// In ar, this message translates to:
  /// **'تُقبل الشكاوى بعد استلام الطلب وخلال المدة التي تحددها جزلة.'**
  String get complaintNotAllowedBody;

  /// No description provided for @complaintsTitle.
  ///
  /// In ar, this message translates to:
  /// **'شكاواي'**
  String get complaintsTitle;

  /// No description provided for @menuComplaints.
  ///
  /// In ar, this message translates to:
  /// **'شكاواي'**
  String get menuComplaints;

  /// No description provided for @complaintsEmpty.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد شكاوى'**
  String get complaintsEmpty;

  /// No description provided for @complaintsEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'إن واجهتك مشكلة في طلب مستلم، أبلغنا من صفحة الطلب.'**
  String get complaintsEmptyBody;

  /// No description provided for @complaintsError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الشكاوى'**
  String get complaintsError;

  /// No description provided for @complaintTitle.
  ///
  /// In ar, this message translates to:
  /// **'حالة الشكوى'**
  String get complaintTitle;

  /// No description provided for @complaintNumber.
  ///
  /// In ar, this message translates to:
  /// **'شكوى رقم {number}'**
  String complaintNumber(String number);

  /// No description provided for @complaintInReview.
  ///
  /// In ar, this message translates to:
  /// **'قيد المراجعة'**
  String get complaintInReview;

  /// No description provided for @complaintResolved.
  ///
  /// In ar, this message translates to:
  /// **'تم الحل'**
  String get complaintResolved;

  /// No description provided for @complaintClosed.
  ///
  /// In ar, this message translates to:
  /// **'مغلقة'**
  String get complaintClosed;

  /// No description provided for @complaintSubmitted.
  ///
  /// In ar, this message translates to:
  /// **'قُدّمت {when}'**
  String complaintSubmitted(String when);

  /// No description provided for @complaintReceived.
  ///
  /// In ar, this message translates to:
  /// **'تم استلام الشكوى'**
  String get complaintReceived;

  /// No description provided for @complaintReview.
  ///
  /// In ar, this message translates to:
  /// **'مراجعة فريق الدعم'**
  String get complaintReview;

  /// No description provided for @complaintReviewEta.
  ///
  /// In ar, this message translates to:
  /// **'نراجع شكواك ونرد عليك في أقرب وقت'**
  String get complaintReviewEta;

  /// No description provided for @complaintReviewDone.
  ///
  /// In ar, this message translates to:
  /// **'انتهت المراجعة'**
  String get complaintReviewDone;

  /// No description provided for @complaintDecision.
  ///
  /// In ar, this message translates to:
  /// **'قرار الاسترداد'**
  String get complaintDecision;

  /// No description provided for @complaintDecisionPending.
  ///
  /// In ar, this message translates to:
  /// **'بعد انتهاء المراجعة'**
  String get complaintDecisionPending;

  /// No description provided for @complaintRefunded.
  ///
  /// In ar, this message translates to:
  /// **'أُعيد {amount} إلى محفظتك.'**
  String complaintRefunded(String amount);

  /// No description provided for @complaintAttached.
  ///
  /// In ar, this message translates to:
  /// **'الصور المرفقة'**
  String get complaintAttached;

  /// No description provided for @complaintNotFound.
  ///
  /// In ar, this message translates to:
  /// **'الشكوى غير موجودة'**
  String get complaintNotFound;

  /// No description provided for @complaintNotFoundBody.
  ///
  /// In ar, this message translates to:
  /// **'ربما حُذفت أو تخص حسابًا آخر.'**
  String get complaintNotFoundBody;

  /// No description provided for @supportTitle.
  ///
  /// In ar, this message translates to:
  /// **'الدعم والمساعدة'**
  String get supportTitle;

  /// No description provided for @supportHeading.
  ///
  /// In ar, this message translates to:
  /// **'كيف نساعدك؟'**
  String get supportHeading;

  /// No description provided for @supportWhatsapp.
  ///
  /// In ar, this message translates to:
  /// **'واتساب'**
  String get supportWhatsapp;

  /// No description provided for @supportWhatsappBody.
  ///
  /// In ar, this message translates to:
  /// **'نرد خلال دقائق'**
  String get supportWhatsappBody;

  /// No description provided for @supportPhone.
  ///
  /// In ar, this message translates to:
  /// **'اتصال هاتفي'**
  String get supportPhone;

  /// No description provided for @supportEmail.
  ///
  /// In ar, this message translates to:
  /// **'البريد الإلكتروني'**
  String get supportEmail;

  /// No description provided for @supportCancelHelp.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء طلب واسترداد المبلغ'**
  String get supportCancelHelp;

  /// No description provided for @supportComplaintHelp.
  ///
  /// In ar, this message translates to:
  /// **'الإبلاغ عن مشكلة في طلب'**
  String get supportComplaintHelp;

  /// No description provided for @supportMessage.
  ///
  /// In ar, this message translates to:
  /// **'مرحبًا، أحتاج مساعدة من فريق جزلة.'**
  String get supportMessage;

  /// No description provided for @supportMessageOrder.
  ///
  /// In ar, this message translates to:
  /// **'مرحبًا، أحتاج مساعدة في الطلب رقم {number}.'**
  String supportMessageOrder(String number);

  /// No description provided for @supportOpenFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر فتح التطبيق. جرّب وسيلة أخرى.'**
  String get supportOpenFailed;

  /// No description provided for @orderNeedHelp.
  ///
  /// In ar, this message translates to:
  /// **'تحتاج مساعدة في هذا الطلب؟'**
  String get orderNeedHelp;

  /// No description provided for @charityTitle.
  ///
  /// In ar, this message translates to:
  /// **'سهم الخير'**
  String get charityTitle;

  /// No description provided for @charityTagline.
  ///
  /// In ar, this message translates to:
  /// **'اذبح لوجه الله، ونحن نتكفّل بالذبح والتقطيع والتوزيع'**
  String get charityTagline;

  /// No description provided for @charityOngoing.
  ///
  /// In ar, this message translates to:
  /// **'صدقة جارية'**
  String get charityOngoing;

  /// No description provided for @charityServiceLine.
  ///
  /// In ar, this message translates to:
  /// **'صدقة جارية · باقي {left} في الدفعة {number}'**
  String charityServiceLine(int left, int number);

  /// No description provided for @charityCamel.
  ///
  /// In ar, this message translates to:
  /// **'حاشي صدقة'**
  String get charityCamel;

  /// No description provided for @charityCalf.
  ///
  /// In ar, this message translates to:
  /// **'عجل صدقة'**
  String get charityCalf;

  /// No description provided for @charityBatch.
  ///
  /// In ar, this message translates to:
  /// **'{animal} · الدفعة {number}'**
  String charityBatch(String animal, int number);

  /// No description provided for @charitySharesOf.
  ///
  /// In ar, this message translates to:
  /// **'{taken} من {total, plural, =1{سهم واحد} =2{سهمين} few{{total} أسهم} other{{total} سهم}}'**
  String charitySharesOf(int taken, int total);

  /// No description provided for @charitySharesLeft.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{باقي سهم واحد} =2{باقي سهمان} few{باقي {count} أسهم} other{باقي {count} سهمًا}}'**
  String charitySharesLeft(int count);

  /// No description provided for @charityContribute.
  ///
  /// In ar, this message translates to:
  /// **'ساهم بسهم · {price}'**
  String charityContribute(String price);

  /// No description provided for @charityHowTitle.
  ///
  /// In ar, this message translates to:
  /// **'كيف يعمل؟'**
  String get charityHowTitle;

  /// No description provided for @charityHow1.
  ///
  /// In ar, this message translates to:
  /// **'اختر سهمك'**
  String get charityHow1;

  /// No description provided for @charityHow1Body.
  ///
  /// In ar, this message translates to:
  /// **'سُبع حاشي أو عجل، أو ذبيحة غنم كاملة'**
  String get charityHow1Body;

  /// No description provided for @charityHow2.
  ///
  /// In ar, this message translates to:
  /// **'حدّد النيّة'**
  String get charityHow2;

  /// No description provided for @charityHow2Body.
  ///
  /// In ar, this message translates to:
  /// **'عن نفسك أو عن والديك أو إهداء'**
  String get charityHow2Body;

  /// No description provided for @charityHow3.
  ///
  /// In ar, this message translates to:
  /// **'نذبح ونوزّع'**
  String get charityHow3;

  /// No description provided for @charityHow3Body.
  ///
  /// In ar, this message translates to:
  /// **'بإشراف شرعي، والتوزيع على أسر مسجّلة'**
  String get charityHow3Body;

  /// No description provided for @charityHow4.
  ///
  /// In ar, this message translates to:
  /// **'يصلك التوثيق'**
  String get charityHow4;

  /// No description provided for @charityHow4Body.
  ///
  /// In ar, this message translates to:
  /// **'صور وفيديو الذبح في «صدقاتي»'**
  String get charityHow4Body;

  /// No description provided for @charityEmpty.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد دفعة مفتوحة الآن'**
  String get charityEmpty;

  /// No description provided for @charityEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'نفتح دفعة جديدة قريبًا.'**
  String get charityEmptyBody;

  /// No description provided for @charityError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل سهم الخير'**
  String get charityError;

  /// No description provided for @charityChooseTitle.
  ///
  /// In ar, this message translates to:
  /// **'اختيار السهم'**
  String get charityChooseTitle;

  /// No description provided for @charityChooseHeading.
  ///
  /// In ar, this message translates to:
  /// **'اختر نوع المساهمة'**
  String get charityChooseHeading;

  /// No description provided for @charityOnFull.
  ///
  /// In ar, this message translates to:
  /// **'يُذبح عند اكتمال {count} أسهم'**
  String charityOnFull(int count);

  /// No description provided for @charityShareCount.
  ///
  /// In ar, this message translates to:
  /// **'عدد الأسهم'**
  String get charityShareCount;

  /// No description provided for @charityLeftInBatch.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{باقي سهم واحد في هذه الدفعة} =2{باقي سهمان في هذه الدفعة} few{باقي {count} أسهم في هذه الدفعة} other{باقي {count} سهمًا في هذه الدفعة}}'**
  String charityLeftInBatch(int count);

  /// No description provided for @charityFewer.
  ///
  /// In ar, this message translates to:
  /// **'سهم أقل'**
  String get charityFewer;

  /// No description provided for @charityMore.
  ///
  /// In ar, this message translates to:
  /// **'سهم أكثر'**
  String get charityMore;

  /// No description provided for @charityRule.
  ///
  /// In ar, this message translates to:
  /// **'الحاشي والعجل يجوز فيهما الاشتراك بسبعة أسهم، أما الغنم فلا يقبل الاشتراك.'**
  String get charityRule;

  /// No description provided for @charityNext.
  ///
  /// In ar, this message translates to:
  /// **'التالي · {price}'**
  String charityNext(String price);

  /// No description provided for @charityIntentionTitle.
  ///
  /// In ar, this message translates to:
  /// **'النيّة'**
  String get charityIntentionTitle;

  /// No description provided for @charityForWhom.
  ///
  /// In ar, this message translates to:
  /// **'عمّن هذه الصدقة؟'**
  String get charityForWhom;

  /// No description provided for @charityForParents.
  ///
  /// In ar, this message translates to:
  /// **'عن والديّ'**
  String get charityForParents;

  /// No description provided for @charityForDeceased.
  ///
  /// In ar, this message translates to:
  /// **'عن متوفّى'**
  String get charityForDeceased;

  /// No description provided for @charityForGift.
  ///
  /// In ar, this message translates to:
  /// **'إهداء لشخص'**
  String get charityForGift;

  /// No description provided for @charityForSelf.
  ///
  /// In ar, this message translates to:
  /// **'عن نفسي'**
  String get charityForSelf;

  /// No description provided for @charityNameLabel.
  ///
  /// In ar, this message translates to:
  /// **'الاسم الذي تُذكر عنه الصدقة'**
  String get charityNameLabel;

  /// No description provided for @charityPay.
  ///
  /// In ar, this message translates to:
  /// **'ادفع {price}'**
  String charityPay(String price);

  /// No description provided for @charityPayFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر إتمام الدفع، حاول مرة أخرى.'**
  String get charityPayFailed;

  /// No description provided for @charitySharesGone.
  ///
  /// In ar, this message translates to:
  /// **'اكتملت أسهم هذه الدفعة. اختر من جديد.'**
  String get charitySharesGone;

  /// No description provided for @charityWalletBalance.
  ///
  /// In ar, this message translates to:
  /// **'رصيد محفظتك {amount} ر.س. تُدفع المساهمة من المحفظة كاملة فقط.'**
  String charityWalletBalance(String amount);

  /// No description provided for @charityWalletShort.
  ///
  /// In ar, this message translates to:
  /// **'رصيد المحفظة لا يكفي لهذه المساهمة. اختر طريقة دفع أخرى.'**
  String get charityWalletShort;

  /// No description provided for @charityWalletOff.
  ///
  /// In ar, this message translates to:
  /// **'الدفع من المحفظة غير متاح الآن. اختر طريقة دفع أخرى.'**
  String get charityWalletOff;

  /// No description provided for @charityDoneTitle.
  ///
  /// In ar, this message translates to:
  /// **'تقبّل الله منك'**
  String get charityDoneTitle;

  /// No description provided for @charityDoneBody.
  ///
  /// In ar, this message translates to:
  /// **'سُجّل سهمك في {name} · الدفعة {number}'**
  String charityDoneBody(String name, int number);

  /// No description provided for @charityFor.
  ///
  /// In ar, this message translates to:
  /// **'عن'**
  String get charityFor;

  /// No description provided for @charityAmount.
  ///
  /// In ar, this message translates to:
  /// **'المبلغ'**
  String get charityAmount;

  /// No description provided for @charityMine.
  ///
  /// In ar, this message translates to:
  /// **'صدقاتي والتوثيق'**
  String get charityMine;

  /// No description provided for @charityBackHome.
  ///
  /// In ar, this message translates to:
  /// **'العودة للرئيسية'**
  String get charityBackHome;

  /// No description provided for @charityMineTitle.
  ///
  /// In ar, this message translates to:
  /// **'صدقاتي'**
  String get charityMineTitle;

  /// No description provided for @charityMineCount.
  ///
  /// In ar, this message translates to:
  /// **'صدقات'**
  String get charityMineCount;

  /// No description provided for @charityCurrency.
  ///
  /// In ar, this message translates to:
  /// **'ر.س'**
  String get charityCurrency;

  /// No description provided for @charityMineEmpty.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد صدقات بعد'**
  String get charityMineEmpty;

  /// No description provided for @charityMineEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'ساهم بسهم في ذبيحة صدقة، ويصلك توثيق الذبح والتوزيع هنا.'**
  String get charityMineEmptyBody;

  /// No description provided for @charityNameBatch.
  ///
  /// In ar, this message translates to:
  /// **'{name} · الدفعة {number}'**
  String charityNameBatch(String name, int number);

  /// No description provided for @charityAwaiting.
  ///
  /// In ar, this message translates to:
  /// **'بانتظار الذبح'**
  String get charityAwaiting;

  /// No description provided for @charitySlaughtered.
  ///
  /// In ar, this message translates to:
  /// **'تم الذبح'**
  String get charitySlaughtered;

  /// No description provided for @charityShares.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{سهم واحد} =2{سهمان} few{{count} أسهم} other{{count} سهمًا}}'**
  String charityShares(int count);

  /// No description provided for @charityOnBehalf.
  ///
  /// In ar, this message translates to:
  /// **'عن {name}'**
  String charityOnBehalf(String name);

  /// No description provided for @charityWaitingShares.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{بانتظار اكتمال الأسهم · باقي سهم واحد} =2{بانتظار اكتمال الأسهم · باقي سهمان} few{بانتظار اكتمال الأسهم · باقي {count} أسهم} other{بانتظار اكتمال الأسهم · باقي {count} سهمًا}}'**
  String charityWaitingShares(int count);

  /// No description provided for @charityWaitingSlaughter.
  ///
  /// In ar, this message translates to:
  /// **'اكتملت الأسهم · بانتظار موعد الذبح'**
  String get charityWaitingSlaughter;

  /// No description provided for @charityWatch.
  ///
  /// In ar, this message translates to:
  /// **'مشاهدة فيديو الذبح'**
  String get charityWatch;

  /// No description provided for @charitySheep.
  ///
  /// In ar, this message translates to:
  /// **'ذبيحة غنم'**
  String get charitySheep;

  /// No description provided for @charityWhole.
  ///
  /// In ar, this message translates to:
  /// **'ذبيحة كاملة'**
  String get charityWhole;

  /// No description provided for @charityNameShort.
  ///
  /// In ar, this message translates to:
  /// **'الاسم من حرفين على الأقل'**
  String get charityNameShort;

  /// No description provided for @charityAwaitingPayment.
  ///
  /// In ar, this message translates to:
  /// **'بانتظار الدفع'**
  String get charityAwaitingPayment;

  /// No description provided for @charityPaymentFailed.
  ///
  /// In ar, this message translates to:
  /// **'لم يكتمل الدفع'**
  String get charityPaymentFailed;

  /// No description provided for @charitySlaughteredOn.
  ///
  /// In ar, this message translates to:
  /// **'ذُبحت {date}'**
  String charitySlaughteredOn(String date);

  /// No description provided for @charityProofPhoto.
  ///
  /// In ar, this message translates to:
  /// **'صورة توثيق الذبح'**
  String get charityProofPhoto;

  /// No description provided for @pointsTitle.
  ///
  /// In ar, this message translates to:
  /// **'نقاطي'**
  String get pointsTitle;

  /// No description provided for @pointsBalance.
  ///
  /// In ar, this message translates to:
  /// **'رصيدك'**
  String get pointsBalance;

  /// No description provided for @pointsUnit.
  ///
  /// In ar, this message translates to:
  /// **'نقطة'**
  String get pointsUnit;

  /// No description provided for @pointsWorth.
  ///
  /// In ar, this message translates to:
  /// **'قيمتها {value}'**
  String pointsWorth(String value);

  /// No description provided for @pointsExpiring.
  ///
  /// In ar, this message translates to:
  /// **'تنتهي {count, plural, =1{نقطة واحدة} =2{نقطتين} few{{count} نقاط} other{{count} نقطة}} في {date}'**
  String pointsExpiring(int count, String date);

  /// No description provided for @pointsTierNext.
  ///
  /// In ar, this message translates to:
  /// **'باقي {count, plural, =1{نقطة واحدة} =2{نقطتين} few{{count} نقاط} other{{count} نقطة}} {tier}'**
  String pointsTierNext(int count, String tier);

  /// No description provided for @pointsTierBronze.
  ///
  /// In ar, this message translates to:
  /// **'المستوى البرونزي'**
  String get pointsTierBronze;

  /// No description provided for @pointsTierSilver.
  ///
  /// In ar, this message translates to:
  /// **'المستوى الفضي'**
  String get pointsTierSilver;

  /// No description provided for @pointsTierGold.
  ///
  /// In ar, this message translates to:
  /// **'المستوى الذهبي'**
  String get pointsTierGold;

  /// No description provided for @pointsTierPlatinum.
  ///
  /// In ar, this message translates to:
  /// **'المستوى البلاتيني'**
  String get pointsTierPlatinum;

  /// No description provided for @pointsHistory.
  ///
  /// In ar, this message translates to:
  /// **'سجل النقاط'**
  String get pointsHistory;

  /// No description provided for @pointsHowTitle.
  ///
  /// In ar, this message translates to:
  /// **'كيف تكسب النقاط'**
  String get pointsHowTitle;

  /// No description provided for @pointsPerRiyal.
  ///
  /// In ar, this message translates to:
  /// **'كل ريال تشتري به'**
  String get pointsPerRiyal;

  /// No description provided for @pointsPerRiyalBody.
  ///
  /// In ar, this message translates to:
  /// **'تُضاف بعد استلام الطلب'**
  String get pointsPerRiyalBody;

  /// No description provided for @pointsStory.
  ///
  /// In ar, this message translates to:
  /// **'انشر قصة استلام'**
  String get pointsStory;

  /// No description provided for @pointsStoryBody.
  ///
  /// In ar, this message translates to:
  /// **'مرة واحدة لكل طلب'**
  String get pointsStoryBody;

  /// No description provided for @pointsRating.
  ///
  /// In ar, this message translates to:
  /// **'قيّم طلبك'**
  String get pointsRating;

  /// No description provided for @pointsRatingBody.
  ///
  /// In ar, this message translates to:
  /// **'بعد التسليم'**
  String get pointsRatingBody;

  /// No description provided for @pointsReferral.
  ///
  /// In ar, this message translates to:
  /// **'ادعُ صديقًا'**
  String get pointsReferral;

  /// No description provided for @pointsReferralBody.
  ///
  /// In ar, this message translates to:
  /// **'عند تسليم أول طلب له'**
  String get pointsReferralBody;

  /// No description provided for @pointsPlusUnit.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{+نقطة واحدة} =2{+نقطتين} few{+{count} نقاط} other{+{count} نقطة}}'**
  String pointsPlusUnit(int count);

  /// No description provided for @pointsError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل النقاط'**
  String get pointsError;

  /// No description provided for @pointsFilterAll.
  ///
  /// In ar, this message translates to:
  /// **'الكل'**
  String get pointsFilterAll;

  /// No description provided for @pointsFilterEarned.
  ///
  /// In ar, this message translates to:
  /// **'مكتسبة'**
  String get pointsFilterEarned;

  /// No description provided for @pointsFilterRedeemed.
  ///
  /// In ar, this message translates to:
  /// **'مستبدلة'**
  String get pointsFilterRedeemed;

  /// No description provided for @pointsTxOrder.
  ///
  /// In ar, this message translates to:
  /// **'طلب #{number}'**
  String pointsTxOrder(String number);

  /// No description provided for @pointsTxEarn.
  ///
  /// In ar, this message translates to:
  /// **'نقاط طلب'**
  String get pointsTxEarn;

  /// No description provided for @pointsTxBonus.
  ///
  /// In ar, this message translates to:
  /// **'نقاط مكافأة'**
  String get pointsTxBonus;

  /// No description provided for @pointsTxRedeem.
  ///
  /// In ar, this message translates to:
  /// **'استبدال نقاط'**
  String get pointsTxRedeem;

  /// No description provided for @pointsTxExpire.
  ///
  /// In ar, this message translates to:
  /// **'نقاط منتهية'**
  String get pointsTxExpire;

  /// No description provided for @pointsTxReversal.
  ///
  /// In ar, this message translates to:
  /// **'استرجاع نقاط'**
  String get pointsTxReversal;

  /// No description provided for @pointsTxAdminCredit.
  ///
  /// In ar, this message translates to:
  /// **'إضافة من جزلة'**
  String get pointsTxAdminCredit;

  /// No description provided for @pointsTxAdminDebit.
  ///
  /// In ar, this message translates to:
  /// **'خصم من جزلة'**
  String get pointsTxAdminDebit;

  /// No description provided for @pointsTxOther.
  ///
  /// In ar, this message translates to:
  /// **'حركة نقاط'**
  String get pointsTxOther;

  /// No description provided for @pointsHistoryEmpty.
  ///
  /// In ar, this message translates to:
  /// **'لا حركات نقاط بعد'**
  String get pointsHistoryEmpty;

  /// No description provided for @pointsHistoryEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'تظهر هنا النقاط التي تكسبها وتستبدلها.'**
  String get pointsHistoryEmptyBody;

  /// No description provided for @pointsFilterEmpty.
  ///
  /// In ar, this message translates to:
  /// **'لا حركات هنا'**
  String get pointsFilterEmpty;

  /// No description provided for @pointsMore.
  ///
  /// In ar, this message translates to:
  /// **'عرض المزيد'**
  String get pointsMore;

  /// No description provided for @charityCamelSeventh.
  ///
  /// In ar, this message translates to:
  /// **'سبع حاشي'**
  String get charityCamelSeventh;

  /// No description provided for @charityCalfSeventh.
  ///
  /// In ar, this message translates to:
  /// **'سبع عجل'**
  String get charityCalfSeventh;

  /// No description provided for @charityWholeSheep.
  ///
  /// In ar, this message translates to:
  /// **'ذبيحة غنم كاملة'**
  String get charityWholeSheep;

  /// No description provided for @charityPointsToEarn.
  ///
  /// In ar, this message translates to:
  /// **'نقاط تكسبها'**
  String get charityPointsToEarn;

  /// No description provided for @charityEarned.
  ///
  /// In ar, this message translates to:
  /// **'كسبت {count, plural, =1{نقطة واحدة} =2{نقطتين} few{{count} نقاط} other{{count} نقطة}}'**
  String charityEarned(int count);

  /// No description provided for @pointsCharity.
  ///
  /// In ar, this message translates to:
  /// **'ساهم في سهم الخير'**
  String get pointsCharity;

  /// No description provided for @pointsCharityBody.
  ///
  /// In ar, this message translates to:
  /// **'لكل مساهمة'**
  String get pointsCharityBody;

  /// No description provided for @cartPointsDiscount.
  ///
  /// In ar, this message translates to:
  /// **'خصم النقاط'**
  String get cartPointsDiscount;

  /// No description provided for @reviewUsePoints.
  ///
  /// In ar, this message translates to:
  /// **'استخدم {count} نقطة · خصم {value}'**
  String reviewUsePoints(int count, String value);

  /// No description provided for @reviewPointsBalance.
  ///
  /// In ar, this message translates to:
  /// **'رصيدك {count} نقطة'**
  String reviewPointsBalance(int count);

  /// No description provided for @charityDistributedIn.
  ///
  /// In ar, this message translates to:
  /// **'وُزّعت في {area}'**
  String charityDistributedIn(String area);

  /// No description provided for @charityFamiliesServed.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{استفادت أسرة واحدة} =2{استفادت أسرتان} few{استفادت {count} أسر} other{استفادت {count} أسرة}}'**
  String charityFamiliesServed(int count);

  /// No description provided for @charityMonthTitle.
  ///
  /// In ar, this message translates to:
  /// **'أثركم هذا الشهر'**
  String get charityMonthTitle;

  /// No description provided for @charityMonthSacrifices.
  ///
  /// In ar, this message translates to:
  /// **'ذبيحة'**
  String get charityMonthSacrifices;

  /// No description provided for @charityMonthFamilies.
  ///
  /// In ar, this message translates to:
  /// **'أسرة'**
  String get charityMonthFamilies;

  /// No description provided for @charityMonthShares.
  ///
  /// In ar, this message translates to:
  /// **'سهم'**
  String get charityMonthShares;

  /// No description provided for @cmsPopupOpen.
  ///
  /// In ar, this message translates to:
  /// **'عرض'**
  String get cmsPopupOpen;

  /// No description provided for @cmsFaq.
  ///
  /// In ar, this message translates to:
  /// **'الأسئلة الشائعة'**
  String get cmsFaq;

  /// No description provided for @cmsAbout.
  ///
  /// In ar, this message translates to:
  /// **'عن جزلة'**
  String get cmsAbout;

  /// No description provided for @ratingRateOrder.
  ///
  /// In ar, this message translates to:
  /// **'قيّم طلبك'**
  String get ratingRateOrder;

  /// No description provided for @ratingSheetTitle.
  ///
  /// In ar, this message translates to:
  /// **'كيف كان طلبك؟'**
  String get ratingSheetTitle;

  /// No description provided for @ratingOrder.
  ///
  /// In ar, this message translates to:
  /// **'الطلب'**
  String get ratingOrder;

  /// No description provided for @ratingVendor.
  ///
  /// In ar, this message translates to:
  /// **'المتجر'**
  String get ratingVendor;

  /// No description provided for @ratingDelivery.
  ///
  /// In ar, this message translates to:
  /// **'التوصيل'**
  String get ratingDelivery;

  /// No description provided for @ratingComment.
  ///
  /// In ar, this message translates to:
  /// **'تعليقك (اختياري)'**
  String get ratingComment;

  /// No description provided for @ratingCommentHint.
  ///
  /// In ar, this message translates to:
  /// **'اكتب رأيك في الطلب'**
  String get ratingCommentHint;

  /// No description provided for @ratingSend.
  ///
  /// In ar, this message translates to:
  /// **'إرسال التقييم'**
  String get ratingSend;

  /// No description provided for @ratingPoints.
  ///
  /// In ar, this message translates to:
  /// **'{points, plural, =1{+نقطة واحدة} =2{+نقطتين} few{+{points} نقاط} other{+{points} نقطة}} عند التقييم'**
  String ratingPoints(int points);

  /// No description provided for @ratingThanks.
  ///
  /// In ar, this message translates to:
  /// **'شكرًا لتقييمك'**
  String get ratingThanks;

  /// No description provided for @ratingFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر إرسال التقييم. حاول مرة أخرى.'**
  String get ratingFailed;

  /// No description provided for @ratingNotReceived.
  ///
  /// In ar, this message translates to:
  /// **'يمكنك تقييم الطلب بعد استلامه.'**
  String get ratingNotReceived;

  /// No description provided for @ratingStars.
  ///
  /// In ar, this message translates to:
  /// **'{stars} من 5'**
  String ratingStars(int stars);

  /// No description provided for @reviewsTitle.
  ///
  /// In ar, this message translates to:
  /// **'التقييمات'**
  String get reviewsTitle;

  /// No description provided for @reviewsMore.
  ///
  /// In ar, this message translates to:
  /// **'عرض المزيد'**
  String get reviewsMore;

  /// No description provided for @complaintRefundedCard.
  ///
  /// In ar, this message translates to:
  /// **'أُعيد {amount} إلى بطاقتك، وقد يتأخر ظهوره في كشف حسابك حسب البنك.'**
  String complaintRefundedCard(String amount);

  /// No description provided for @complaintDecisionRejected.
  ///
  /// In ar, this message translates to:
  /// **'قرار الشكوى'**
  String get complaintDecisionRejected;

  /// No description provided for @complaintDescriptionMin.
  ///
  /// In ar, this message translates to:
  /// **'اكتب 10 أحرف على الأقل'**
  String get complaintDescriptionMin;

  /// No description provided for @featureUnavailable.
  ///
  /// In ar, this message translates to:
  /// **'الخدمة غير متاحة حاليًا'**
  String get featureUnavailable;

  /// No description provided for @complaintDescriptionRange.
  ///
  /// In ar, this message translates to:
  /// **'اكتب وصفًا من 10 إلى 1000 حرف'**
  String get complaintDescriptionRange;

  /// No description provided for @featureUnavailableBody.
  ///
  /// In ar, this message translates to:
  /// **'بتظهر لك هنا أول ما تتوفر من جديد.'**
  String get featureUnavailableBody;

  /// No description provided for @cookItForMe.
  ///
  /// In ar, this message translates to:
  /// **'اطبخها لي'**
  String get cookItForMe;

  /// No description provided for @cookChooseStyle.
  ///
  /// In ar, this message translates to:
  /// **'اختر طريقة الطبخ'**
  String get cookChooseStyle;

  /// No description provided for @cookNone.
  ///
  /// In ar, this message translates to:
  /// **'بدون طبخ'**
  String get cookNone;

  /// No description provided for @cookNoneHint.
  ///
  /// In ar, this message translates to:
  /// **'تستلم اللحم نيئًا مقطّعًا'**
  String get cookNoneHint;

  /// No description provided for @cookExtraEach.
  ///
  /// In ar, this message translates to:
  /// **'{price} للوحدة'**
  String cookExtraEach(String price);

  /// No description provided for @cookEarliestDay.
  ///
  /// In ar, this message translates to:
  /// **'أقرب يوم للتوصيل: {day}'**
  String cookEarliestDay(String day);

  /// No description provided for @cookLine.
  ///
  /// In ar, this message translates to:
  /// **'الطبخ ({dish})'**
  String cookLine(String dish);

  /// No description provided for @cookServes.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =0{يكفي {count} شخص} =1{يكفي شخصًا واحدًا} =2{يكفي شخصين} few{يكفي {count} أشخاص} many{يكفي {count} شخصًا} other{يكفي {count} شخص}}'**
  String cookServes(int count);

  /// No description provided for @cookReadyInMinutes.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =0{جاهز خلال {count} دقيقة} =1{جاهز خلال دقيقة} =2{جاهز خلال دقيقتين} few{جاهز خلال {count} دقائق} many{جاهز خلال {count} دقيقة} other{جاهز خلال {count} دقيقة}}'**
  String cookReadyInMinutes(int count);

  /// No description provided for @cookReadyInHours.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =0{جاهز خلال {count} ساعة} =1{جاهز خلال ساعة} =2{جاهز خلال ساعتين} few{جاهز خلال {count} ساعات} many{جاهز خلال {count} ساعة} other{جاهز خلال {count} ساعة}}'**
  String cookReadyInHours(int count);

  /// No description provided for @cookedDishes.
  ///
  /// In ar, this message translates to:
  /// **'الأطباق الجاهزة'**
  String get cookedDishes;

  /// No description provided for @cookedDishesAll.
  ///
  /// In ar, this message translates to:
  /// **'الكل'**
  String get cookedDishesAll;

  /// No description provided for @cookedDishesEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد أطباق الآن'**
  String get cookedDishesEmptyTitle;

  /// No description provided for @cookedDishesEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'نضيف أطباقًا جديدة باستمرار، عُد إلينا لاحقًا.'**
  String get cookedDishesEmptyBody;

  /// No description provided for @cookedDishesError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الأطباق'**
  String get cookedDishesError;

  /// No description provided for @cartIsolatedCooking.
  ///
  /// In ar, this message translates to:
  /// **'الأطباق المطبوخة لازم تكون في سلة لحالها، فرّغ السلة عشان تكمل'**
  String get cartIsolatedCooking;

  /// No description provided for @cartIsolatedAdha.
  ///
  /// In ar, this message translates to:
  /// **'الأضحية لازم تكون في سلة لحالها، فرّغ السلة عشان تكمل'**
  String get cartIsolatedAdha;

  /// No description provided for @cartEmptyAndContinue.
  ///
  /// In ar, this message translates to:
  /// **'تفريغ السلة والمتابعة'**
  String get cartEmptyAndContinue;

  /// No description provided for @cookStagePreparing.
  ///
  /// In ar, this message translates to:
  /// **'يتجهّز اللحم في جزلة'**
  String get cookStagePreparing;

  /// No description provided for @cookStageAtKitchen.
  ///
  /// In ar, this message translates to:
  /// **'في المطبخ'**
  String get cookStageAtKitchen;

  /// No description provided for @cookStageCooking.
  ///
  /// In ar, this message translates to:
  /// **'يُطبخ الآن'**
  String get cookStageCooking;

  /// No description provided for @cookStageReady.
  ///
  /// In ar, this message translates to:
  /// **'جاهز'**
  String get cookStageReady;

  /// No description provided for @cookStageOnTheWay.
  ///
  /// In ar, this message translates to:
  /// **'في الطريق إليك'**
  String get cookStageOnTheWay;

  /// No description provided for @cookKitchen.
  ///
  /// In ar, this message translates to:
  /// **'المطبخ: {name}'**
  String cookKitchen(String name);

  /// No description provided for @occServicesTileTitle.
  ///
  /// In ar, this message translates to:
  /// **'ذبائح المناسبات'**
  String get occServicesTileTitle;

  /// No description provided for @occServicesTileSubtitle.
  ///
  /// In ar, this message translates to:
  /// **'عقيقة، زواج، عزائم… نجهّزها لك'**
  String get occServicesTileSubtitle;

  /// No description provided for @occTitle.
  ///
  /// In ar, this message translates to:
  /// **'طلب مناسبة'**
  String get occTitle;

  /// No description provided for @occStep.
  ///
  /// In ar, this message translates to:
  /// **'الخطوة {i} من {n}: {label}'**
  String occStep(int i, int n, String label);

  /// No description provided for @occStepType.
  ///
  /// In ar, this message translates to:
  /// **'نوع المناسبة'**
  String get occStepType;

  /// No description provided for @occStepDetails.
  ///
  /// In ar, this message translates to:
  /// **'التفاصيل'**
  String get occStepDetails;

  /// No description provided for @occStepDate.
  ///
  /// In ar, this message translates to:
  /// **'الموعد والعنوان'**
  String get occStepDate;

  /// No description provided for @occWhatType.
  ///
  /// In ar, this message translates to:
  /// **'ما نوع مناسبتك؟'**
  String get occWhatType;

  /// No description provided for @occQuoteNote.
  ///
  /// In ar, this message translates to:
  /// **'نرسل لك عرض سعر خلال 24 ساعة، ولا يُخصم شيء قبل موافقتك.'**
  String get occQuoteNote;

  /// No description provided for @occTypesEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد مناسبات متاحة'**
  String get occTypesEmptyTitle;

  /// No description provided for @occTypesEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'نضيف أنواع المناسبات قريبًا، يمكنك التواصل معنا لطلب خاص.'**
  String get occTypesEmptyBody;

  /// No description provided for @occContactUs.
  ///
  /// In ar, this message translates to:
  /// **'تواصل معنا'**
  String get occContactUs;

  /// No description provided for @occTypesError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل أنواع المناسبات'**
  String get occTypesError;

  /// No description provided for @occCheckConnection.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من الاتصال ثم أعد المحاولة.'**
  String get occCheckConnection;

  /// No description provided for @occGuests.
  ///
  /// In ar, this message translates to:
  /// **'عدد الضيوف'**
  String get occGuests;

  /// No description provided for @occGuestCount.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =0{بدون ضيوف} =1{ضيف واحد} =2{ضيفان} few{{count} ضيوف} many{{count} ضيفًا} other{{count} ضيف}}'**
  String occGuestCount(int count);

  /// No description provided for @occAnimalType.
  ///
  /// In ar, this message translates to:
  /// **'نوع الذبيحة'**
  String get occAnimalType;

  /// No description provided for @occQuantity.
  ///
  /// In ar, this message translates to:
  /// **'عدد الذبائح'**
  String get occQuantity;

  /// No description provided for @occCookSwitch.
  ///
  /// In ar, this message translates to:
  /// **'نطبخ الذبيحة لك'**
  String get occCookSwitch;

  /// No description provided for @occCookSwitchDish.
  ///
  /// In ar, this message translates to:
  /// **'نطبخ الذبيحة لك ({dish})'**
  String occCookSwitchDish(String dish);

  /// No description provided for @occHostName.
  ///
  /// In ar, this message translates to:
  /// **'اسم صاحب المناسبة'**
  String get occHostName;

  /// No description provided for @occHostNamePlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'اكتب هنا'**
  String get occHostNamePlaceholder;

  /// No description provided for @occHostNameHint.
  ///
  /// In ar, this message translates to:
  /// **'يظهر في عرض السعر والفاتورة'**
  String get occHostNameHint;

  /// No description provided for @occHostNameRequired.
  ///
  /// In ar, this message translates to:
  /// **'اسم صاحب المناسبة مطلوب'**
  String get occHostNameRequired;

  /// No description provided for @occNotes.
  ///
  /// In ar, this message translates to:
  /// **'ملاحظات للمتجر'**
  String get occNotes;

  /// No description provided for @occNotesReviewHint.
  ///
  /// In ar, this message translates to:
  /// **'أي ملاحظة تُرسل طلبك للمراجعة قبل عرض السعر.'**
  String get occNotesReviewHint;

  /// No description provided for @occDetailsError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر حفظ التفاصيل'**
  String get occDetailsError;

  /// No description provided for @occDetailsErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'لم يُفقد ما أدخلته، أعد المحاولة.'**
  String get occDetailsErrorBody;

  /// No description provided for @occFulfilment.
  ///
  /// In ar, this message translates to:
  /// **'طريقة الاستلام'**
  String get occFulfilment;

  /// No description provided for @occDelivery.
  ///
  /// In ar, this message translates to:
  /// **'توصيل'**
  String get occDelivery;

  /// No description provided for @occPickup.
  ///
  /// In ar, this message translates to:
  /// **'استلام من المتجر'**
  String get occPickup;

  /// No description provided for @occPickupCookDisabled.
  ///
  /// In ar, this message translates to:
  /// **'الاستلام غير متاح مع الطبخ، نوصل الذبائح المطبوخة إليك.'**
  String get occPickupCookDisabled;

  /// No description provided for @occAddress.
  ///
  /// In ar, this message translates to:
  /// **'العنوان'**
  String get occAddress;

  /// No description provided for @occChooseAddress.
  ///
  /// In ar, this message translates to:
  /// **'اختر العنوان'**
  String get occChooseAddress;

  /// No description provided for @occPickupPoint.
  ///
  /// In ar, this message translates to:
  /// **'نقطة الاستلام'**
  String get occPickupPoint;

  /// No description provided for @occPickupAt.
  ///
  /// In ar, this message translates to:
  /// **'نقطة الاستلام: {name}، {address}'**
  String occPickupAt(String name, String address);

  /// No description provided for @occEventDay.
  ///
  /// In ar, this message translates to:
  /// **'يوم المناسبة'**
  String get occEventDay;

  /// No description provided for @occDayFull.
  ///
  /// In ar, this message translates to:
  /// **'مكتمل'**
  String get occDayFull;

  /// No description provided for @occDayClosed.
  ///
  /// In ar, this message translates to:
  /// **'مغلق'**
  String get occDayClosed;

  /// No description provided for @occArrivalWindow.
  ///
  /// In ar, this message translates to:
  /// **'نصل {window}'**
  String occArrivalWindow(String window);

  /// No description provided for @occPickupWindow.
  ///
  /// In ar, this message translates to:
  /// **'استلم {window}'**
  String occPickupWindow(String window);

  /// No description provided for @occChooseDayFirst.
  ///
  /// In ar, this message translates to:
  /// **'اختر يومًا لعرض وقت الوصول'**
  String get occChooseDayFirst;

  /// No description provided for @occRiyadhTime.
  ///
  /// In ar, this message translates to:
  /// **'{date} · بتوقيت الرياض'**
  String occRiyadhTime(String date);

  /// No description provided for @occLocationNote.
  ///
  /// In ar, this message translates to:
  /// **'وصف موقع المناسبة'**
  String get occLocationNote;

  /// No description provided for @occOutOfCoverageTitle.
  ///
  /// In ar, this message translates to:
  /// **'هذا العنوان خارج التغطية حاليًا'**
  String get occOutOfCoverageTitle;

  /// No description provided for @occOutOfCoverageBody.
  ///
  /// In ar, this message translates to:
  /// **'اختر عنوانًا آخر أو اطلب تواصل فريقنا لتنسيق خاص.'**
  String get occOutOfCoverageBody;

  /// No description provided for @occDaysEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد أيام متاحة'**
  String get occDaysEmptyTitle;

  /// No description provided for @occDaysEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'المتاجر مكتملة في هذه الفترة، جرّب عنوانًا آخر أو موعدًا لاحقًا.'**
  String get occDaysEmptyBody;

  /// No description provided for @occDaysError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الأيام المتاحة'**
  String get occDaysError;

  /// No description provided for @occNext.
  ///
  /// In ar, this message translates to:
  /// **'التالي'**
  String get occNext;

  /// No description provided for @occSubmit.
  ///
  /// In ar, this message translates to:
  /// **'إرسال الطلب'**
  String get occSubmit;

  /// No description provided for @occEstimate.
  ///
  /// In ar, this message translates to:
  /// **'تقدير مبدئي'**
  String get occEstimate;

  /// No description provided for @occTotal.
  ///
  /// In ar, this message translates to:
  /// **'الإجمالي'**
  String get occTotal;

  /// No description provided for @occVatIncluded.
  ///
  /// In ar, this message translates to:
  /// **'شامل ضريبة القيمة المضافة 15%'**
  String get occVatIncluded;

  /// No description provided for @occSubmittedNeedsQuote.
  ///
  /// In ar, this message translates to:
  /// **'استلمنا طلبك، ونرسل لك عرض السعر خلال 24 ساعة.'**
  String get occSubmittedNeedsQuote;

  /// No description provided for @occQuoteTitle.
  ///
  /// In ar, this message translates to:
  /// **'عرض السعر'**
  String get occQuoteTitle;

  /// No description provided for @occValidUntil.
  ///
  /// In ar, this message translates to:
  /// **'ساري حتى {date}'**
  String occValidUntil(String date);

  /// No description provided for @occQuoteExpired.
  ///
  /// In ar, this message translates to:
  /// **'انتهت صلاحية العرض'**
  String get occQuoteExpired;

  /// No description provided for @occExpiredBannerTitle.
  ///
  /// In ar, this message translates to:
  /// **'العرض لم يعد ساريًا'**
  String get occExpiredBannerTitle;

  /// No description provided for @occExpiredBannerBody.
  ///
  /// In ar, this message translates to:
  /// **'الأسعار قد تتغير، اطلب عرضًا جديدًا لنفس التفاصيل.'**
  String get occExpiredBannerBody;

  /// No description provided for @occAccept.
  ///
  /// In ar, this message translates to:
  /// **'قبول العرض'**
  String get occAccept;

  /// No description provided for @occRequestChange.
  ///
  /// In ar, this message translates to:
  /// **'طلب تعديل'**
  String get occRequestChange;

  /// No description provided for @occRequestChangeTitle.
  ///
  /// In ar, this message translates to:
  /// **'ماذا تريد أن نعدّل؟'**
  String get occRequestChangeTitle;

  /// No description provided for @occRequestChangeHint.
  ///
  /// In ar, this message translates to:
  /// **'مثال: نبيها 3 ذبائح بدل 2'**
  String get occRequestChangeHint;

  /// No description provided for @occRequestChangeSend.
  ///
  /// In ar, this message translates to:
  /// **'إرسال طلب التعديل'**
  String get occRequestChangeSend;

  /// No description provided for @occRequestNewQuote.
  ///
  /// In ar, this message translates to:
  /// **'اطلب عرضًا جديدًا'**
  String get occRequestNewQuote;

  /// No description provided for @occAwaitingQuoteTitle.
  ///
  /// In ar, this message translates to:
  /// **'بانتظار عرض السعر'**
  String get occAwaitingQuoteTitle;

  /// No description provided for @occAwaitingQuoteBody.
  ///
  /// In ar, this message translates to:
  /// **'يراجع فريقنا طلبك ويرسل لك العرض خلال 24 ساعة.'**
  String get occAwaitingQuoteBody;

  /// No description provided for @occQuoteError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل العرض'**
  String get occQuoteError;

  /// No description provided for @occStoreNote.
  ///
  /// In ar, this message translates to:
  /// **'ملاحظة المتجر'**
  String get occStoreNote;

  /// No description provided for @occDepositAtAccept.
  ///
  /// In ar, this message translates to:
  /// **'العربون عند القبول ({pct}%)'**
  String occDepositAtAccept(int pct);

  /// No description provided for @occBalance.
  ///
  /// In ar, this message translates to:
  /// **'المتبقي'**
  String get occBalance;

  /// No description provided for @occBalanceDueBy.
  ///
  /// In ar, this message translates to:
  /// **'ادفع المتبقي قبل {date}'**
  String occBalanceDueBy(String date);

  /// No description provided for @occBalanceLockedTitle.
  ///
  /// In ar, this message translates to:
  /// **'يُفتح دفع المتبقي بعد دفع العربون'**
  String get occBalanceLockedTitle;

  /// No description provided for @occPaymentTitle.
  ///
  /// In ar, this message translates to:
  /// **'الدفع'**
  String get occPaymentTitle;

  /// No description provided for @occDepositPart.
  ///
  /// In ar, this message translates to:
  /// **'العربون ({pct}%)'**
  String occDepositPart(int pct);

  /// No description provided for @occBalancePart.
  ///
  /// In ar, this message translates to:
  /// **'المتبقي ({pct}%)'**
  String occBalancePart(int pct);

  /// No description provided for @occFullPart.
  ///
  /// In ar, this message translates to:
  /// **'المبلغ كاملًا'**
  String get occFullPart;

  /// No description provided for @occPaymentMethod.
  ///
  /// In ar, this message translates to:
  /// **'طريقة الدفع'**
  String get occPaymentMethod;

  /// No description provided for @occPayDeposit.
  ///
  /// In ar, this message translates to:
  /// **'ادفع العربون {amount} ر.س'**
  String occPayDeposit(String amount);

  /// No description provided for @occPayBalance.
  ///
  /// In ar, this message translates to:
  /// **'ادفع المتبقي {amount} ر.س'**
  String occPayBalance(String amount);

  /// No description provided for @occPayBalanceShort.
  ///
  /// In ar, this message translates to:
  /// **'ادفع المتبقي'**
  String get occPayBalanceShort;

  /// No description provided for @occPayFull.
  ///
  /// In ar, this message translates to:
  /// **'ادفع المبلغ كاملًا {amount} ر.س'**
  String occPayFull(String amount);

  /// No description provided for @occCodBalance.
  ///
  /// In ar, this message translates to:
  /// **'الدفع عند الاستلام للمتبقي'**
  String get occCodBalance;

  /// No description provided for @occPartPaid.
  ///
  /// In ar, this message translates to:
  /// **'مدفوع'**
  String get occPartPaid;

  /// No description provided for @occPartDue.
  ///
  /// In ar, this message translates to:
  /// **'مستحق الآن'**
  String get occPartDue;

  /// No description provided for @occPartPending.
  ///
  /// In ar, this message translates to:
  /// **'قيد الدفع'**
  String get occPartPending;

  /// No description provided for @occPartCod.
  ///
  /// In ar, this message translates to:
  /// **'عند الاستلام'**
  String get occPartCod;

  /// No description provided for @occPartRefunded.
  ///
  /// In ar, this message translates to:
  /// **'مسترد'**
  String get occPartRefunded;

  /// No description provided for @occPartVoid.
  ///
  /// In ar, this message translates to:
  /// **'ملغي'**
  String get occPartVoid;

  /// No description provided for @occPartLocked.
  ///
  /// In ar, this message translates to:
  /// **'لم يُفتح بعد'**
  String get occPartLocked;

  /// No description provided for @occStatusNeedsQuote.
  ///
  /// In ar, this message translates to:
  /// **'بانتظار التسعير'**
  String get occStatusNeedsQuote;

  /// No description provided for @occStatusQuoted.
  ///
  /// In ar, this message translates to:
  /// **'أُرسل العرض'**
  String get occStatusQuoted;

  /// No description provided for @occStatusAccepted.
  ///
  /// In ar, this message translates to:
  /// **'قُبل العرض'**
  String get occStatusAccepted;

  /// No description provided for @occStatusDepositPaid.
  ///
  /// In ar, this message translates to:
  /// **'دُفع العربون'**
  String get occStatusDepositPaid;

  /// No description provided for @occStatusScheduled.
  ///
  /// In ar, this message translates to:
  /// **'مؤكد'**
  String get occStatusScheduled;

  /// No description provided for @occStatusFulfilled.
  ///
  /// In ar, this message translates to:
  /// **'تم التسليم'**
  String get occStatusFulfilled;

  /// No description provided for @occStatusCancelled.
  ///
  /// In ar, this message translates to:
  /// **'ملغي'**
  String get occStatusCancelled;

  /// No description provided for @occStatusExpired.
  ///
  /// In ar, this message translates to:
  /// **'انتهى العرض'**
  String get occStatusExpired;

  /// No description provided for @occReviewCarcasses.
  ///
  /// In ar, this message translates to:
  /// **'عدد الذبائح كبير، يراجعه فريقنا قبل التسعير.'**
  String get occReviewCarcasses;

  /// No description provided for @occReviewAmount.
  ///
  /// In ar, this message translates to:
  /// **'قيمة الطلب كبيرة، يراجعها فريقنا قبل التسعير.'**
  String get occReviewAmount;

  /// No description provided for @occReviewNotes.
  ///
  /// In ar, this message translates to:
  /// **'يراجع فريقنا ملاحظاتك قبل التسعير.'**
  String get occReviewNotes;

  /// No description provided for @occReviewChange.
  ///
  /// In ar, this message translates to:
  /// **'يراجع فريقنا طلب التعديل.'**
  String get occReviewChange;

  /// No description provided for @occMine.
  ///
  /// In ar, this message translates to:
  /// **'مناسباتي'**
  String get occMine;

  /// No description provided for @occListEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد مناسبات بعد'**
  String get occListEmptyTitle;

  /// No description provided for @occListEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'طلبات مناسباتك ستظهر هنا.'**
  String get occListEmptyBody;

  /// No description provided for @occNewRequest.
  ///
  /// In ar, this message translates to:
  /// **'اطلب مناسبة'**
  String get occNewRequest;

  /// No description provided for @occListError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل مناسباتك'**
  String get occListError;

  /// No description provided for @occNumber.
  ///
  /// In ar, this message translates to:
  /// **'طلب {number}'**
  String occNumber(String number);

  /// No description provided for @occHost.
  ///
  /// In ar, this message translates to:
  /// **'صاحب المناسبة'**
  String get occHost;

  /// No description provided for @occChangeNote.
  ///
  /// In ar, this message translates to:
  /// **'طلب التعديل'**
  String get occChangeNote;

  /// No description provided for @occCancel.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء الطلب'**
  String get occCancel;

  /// No description provided for @occCancelConfirmTitle.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء طلب المناسبة؟'**
  String get occCancelConfirmTitle;

  /// No description provided for @occCancelConfirmBody.
  ///
  /// In ar, this message translates to:
  /// **'لا يمكن التراجع عن الإلغاء.'**
  String get occCancelConfirmBody;

  /// No description provided for @occCancelConfirm.
  ///
  /// In ar, this message translates to:
  /// **'نعم، ألغِ الطلب'**
  String get occCancelConfirm;

  /// No description provided for @occKeep.
  ///
  /// In ar, this message translates to:
  /// **'تراجع'**
  String get occKeep;

  /// No description provided for @occRefundAmount.
  ///
  /// In ar, this message translates to:
  /// **'يُسترد لك {amount} ر.س'**
  String occRefundAmount(String amount);

  /// No description provided for @occNoRefund.
  ///
  /// In ar, this message translates to:
  /// **'لا يوجد مبلغ للاسترداد'**
  String get occNoRefund;

  /// No description provided for @occRefundTo.
  ///
  /// In ar, this message translates to:
  /// **'طريقة الاسترداد'**
  String get occRefundTo;

  /// No description provided for @occRefundCard.
  ///
  /// In ar, this message translates to:
  /// **'إلى البطاقة'**
  String get occRefundCard;

  /// No description provided for @occRefundWallet.
  ///
  /// In ar, this message translates to:
  /// **'إلى المحفظة'**
  String get occRefundWallet;

  /// No description provided for @occRefunds.
  ///
  /// In ar, this message translates to:
  /// **'المبالغ المستردة'**
  String get occRefunds;

  /// No description provided for @occRefundRow.
  ///
  /// In ar, this message translates to:
  /// **'{amount} ر.س · {status}'**
  String occRefundRow(String amount, String status);

  /// No description provided for @occRefundPending.
  ///
  /// In ar, this message translates to:
  /// **'قيد التنفيذ'**
  String get occRefundPending;

  /// No description provided for @occRefundSucceeded.
  ///
  /// In ar, this message translates to:
  /// **'تم الاسترداد'**
  String get occRefundSucceeded;

  /// No description provided for @occRefundFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر الاسترداد'**
  String get occRefundFailed;

  /// No description provided for @occCancelledByCustomer.
  ///
  /// In ar, this message translates to:
  /// **'ألغيت هذا الطلب'**
  String get occCancelledByCustomer;

  /// No description provided for @occCancelledByAdmin.
  ///
  /// In ar, this message translates to:
  /// **'اعتذر فريق جزلة عن هذا الطلب'**
  String get occCancelledByAdmin;

  /// No description provided for @occCancelledBySystem.
  ///
  /// In ar, this message translates to:
  /// **'أُلغي هذا الطلب تلقائيًا'**
  String get occCancelledBySystem;

  /// No description provided for @occTrackOrder.
  ///
  /// In ar, this message translates to:
  /// **'تتبّع الطلب'**
  String get occTrackOrder;

  /// No description provided for @occPayDepositShort.
  ///
  /// In ar, this message translates to:
  /// **'ادفع العربون'**
  String get occPayDepositShort;

  /// No description provided for @occErrDayFull.
  ///
  /// In ar, this message translates to:
  /// **'اكتمل هذا اليوم، اختر يومًا آخر.'**
  String get occErrDayFull;

  /// No description provided for @occErrDayNotAvailable.
  ///
  /// In ar, this message translates to:
  /// **'هذا اليوم غير متاح للحجز، اختر يومًا آخر.'**
  String get occErrDayNotAvailable;

  /// No description provided for @occErrQuoteExpired.
  ///
  /// In ar, this message translates to:
  /// **'انتهت صلاحية العرض، اطلب عرضًا جديدًا.'**
  String get occErrQuoteExpired;

  /// No description provided for @occErrActionNotAllowed.
  ///
  /// In ar, this message translates to:
  /// **'تغيّرت حالة الطلب، حدّث الصفحة وحاول مرة أخرى.'**
  String get occErrActionNotAllowed;

  /// No description provided for @occErrFulfilmentNotSupported.
  ///
  /// In ar, this message translates to:
  /// **'الاستلام غير متاح مع طبخ الذبيحة، اختر التوصيل.'**
  String get occErrFulfilmentNotSupported;

  /// No description provided for @adhaTitle.
  ///
  /// In ar, this message translates to:
  /// **'الأضاحي'**
  String get adhaTitle;

  /// No description provided for @adhaHeroTitle.
  ///
  /// In ar, this message translates to:
  /// **'عيد الأضحى {year}'**
  String adhaHeroTitle(int year);

  /// No description provided for @adhaHeroExpected.
  ///
  /// In ar, this message translates to:
  /// **'المتوقع {date} بحسب الرؤية'**
  String adhaHeroExpected(String date);

  /// No description provided for @adhaPhaseClosed.
  ///
  /// In ar, this message translates to:
  /// **'الحجز مغلق'**
  String get adhaPhaseClosed;

  /// No description provided for @adhaPhaseOpensAt.
  ///
  /// In ar, this message translates to:
  /// **'يبدأ الحجز {date}'**
  String adhaPhaseOpensAt(String date);

  /// No description provided for @adhaPhaseEarly.
  ///
  /// In ar, this message translates to:
  /// **'الحجز المبكر متاح'**
  String get adhaPhaseEarly;

  /// No description provided for @adhaPhaseDirect.
  ///
  /// In ar, this message translates to:
  /// **'الحجز متاح'**
  String get adhaPhaseDirect;

  /// No description provided for @adhaPhaseEnded.
  ///
  /// In ar, this message translates to:
  /// **'انتهى الحجز'**
  String get adhaPhaseEnded;

  /// No description provided for @adhaEarlyOpen.
  ///
  /// In ar, this message translates to:
  /// **'الحجز المبكر مفتوح'**
  String get adhaEarlyOpen;

  /// No description provided for @adhaEarlyUntil.
  ///
  /// In ar, this message translates to:
  /// **'حتى {date}'**
  String adhaEarlyUntil(String date);

  /// No description provided for @adhaEarlyClosed.
  ///
  /// In ar, this message translates to:
  /// **'أُغلق الحجز المبكر'**
  String get adhaEarlyClosed;

  /// No description provided for @adhaEarlyClosedBody.
  ///
  /// In ar, this message translates to:
  /// **'تبقّى الحجز المباشر في أيام العيد حسب التوفر.'**
  String get adhaEarlyClosedBody;

  /// No description provided for @adhaBook.
  ///
  /// In ar, this message translates to:
  /// **'احجز أضحيتك'**
  String get adhaBook;

  /// No description provided for @adhaFromPrice.
  ///
  /// In ar, this message translates to:
  /// **'من {price}'**
  String adhaFromPrice(String price);

  /// No description provided for @adhaEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'الموسم لم يبدأ بعد'**
  String get adhaEmptyTitle;

  /// No description provided for @adhaEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'يفتح الحجز المبكر لعيد الأضحى {year} قريبًا، سنخبرك فور فتحه.'**
  String adhaEmptyBody(int year);

  /// No description provided for @adhaRemindMe.
  ///
  /// In ar, this message translates to:
  /// **'ذكّرني'**
  String get adhaRemindMe;

  /// No description provided for @adhaError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الموسم'**
  String get adhaError;

  /// No description provided for @adhaErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من الاتصال ثم أعد المحاولة.'**
  String get adhaErrorBody;

  /// No description provided for @adhaDayTitle.
  ///
  /// In ar, this message translates to:
  /// **'يوم الذبح'**
  String get adhaDayTitle;

  /// No description provided for @adhaDayQuestion.
  ///
  /// In ar, this message translates to:
  /// **'متى تريد ذبح أضحيتك؟'**
  String get adhaDayQuestion;

  /// No description provided for @adhaHijriDay.
  ///
  /// In ar, this message translates to:
  /// **'{day} ذو الحجة'**
  String adhaHijriDay(int day);

  /// No description provided for @adhaRemaining.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =0{مكتمل} =1{موعد واحد متبقٍ} =2{موعدان متبقيان} few{{count} مواعيد متبقية} many{{count} موعدًا متبقيًا} other{{count} موعد متبقٍ}}'**
  String adhaRemaining(int count);

  /// No description provided for @adhaFull.
  ///
  /// In ar, this message translates to:
  /// **'مكتمل'**
  String get adhaFull;

  /// No description provided for @timeRange.
  ///
  /// In ar, this message translates to:
  /// **'من {start} إلى {end}'**
  String timeRange(String start, String end);

  /// No description provided for @adhaDaysNoteTitle.
  ///
  /// In ar, this message translates to:
  /// **'تتأكد الأيام بعد رؤية الهلال'**
  String get adhaDaysNoteTitle;

  /// No description provided for @adhaDaysNoteBody.
  ///
  /// In ar, this message translates to:
  /// **'ننقل حجزك تلقائيًا إذا تغيّر التاريخ.'**
  String get adhaDaysNoteBody;

  /// No description provided for @adhaDaysEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لم تُعلن الأيام بعد'**
  String get adhaDaysEmptyTitle;

  /// No description provided for @adhaDaysEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'تُؤكَّد أيام الذبح بعد إعلان رؤية الهلال، وسنرسل لك إشعارًا.'**
  String get adhaDaysEmptyBody;

  /// No description provided for @adhaDaysError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الأيام'**
  String get adhaDaysError;

  /// No description provided for @adhaCutsTitle.
  ///
  /// In ar, this message translates to:
  /// **'طريقة التقطيع'**
  String get adhaCutsTitle;

  /// No description provided for @adhaCutsError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل خيارات التقطيع'**
  String get adhaCutsError;

  /// No description provided for @adhaEidRulesTitle.
  ///
  /// In ar, this message translates to:
  /// **'قيود يوم العيد'**
  String get adhaEidRulesTitle;

  /// No description provided for @adhaEidRulesBody.
  ///
  /// In ar, this message translates to:
  /// **'الخيارات الصغيرة متاحة من {date}.'**
  String adhaEidRulesBody(String date);

  /// No description provided for @adhaHashiQuartersOnly.
  ///
  /// In ar, this message translates to:
  /// **'الحاشي يُقطّع أرباعًا فقط.'**
  String get adhaHashiQuartersOnly;

  /// No description provided for @adhaNext.
  ///
  /// In ar, this message translates to:
  /// **'التالي'**
  String get adhaNext;

  /// No description provided for @adhaChooseDay.
  ///
  /// In ar, this message translates to:
  /// **'اختر يوم الذبح'**
  String get adhaChooseDay;

  /// No description provided for @adhaContinue.
  ///
  /// In ar, this message translates to:
  /// **'متابعة'**
  String get adhaContinue;

  /// No description provided for @adhaCancelUntil.
  ///
  /// In ar, this message translates to:
  /// **'يمكنك الإلغاء حتى {date}'**
  String adhaCancelUntil(String date);

  /// No description provided for @adhaErrCancelWindowClosed.
  ///
  /// In ar, this message translates to:
  /// **'انتهت مدة إلغاء الأضحية، تواصل مع خدمة العملاء'**
  String get adhaErrCancelWindowClosed;

  /// No description provided for @adhaErrSlotRequired.
  ///
  /// In ar, this message translates to:
  /// **'اختر فترة الذبح للمتابعة.'**
  String get adhaErrSlotRequired;

  /// No description provided for @adhaErrCutNotAllowed.
  ///
  /// In ar, this message translates to:
  /// **'هذا التقطيع غير متاح في اليوم المختار، غيّر التقطيع أو اليوم.'**
  String get adhaErrCutNotAllowed;

  /// No description provided for @adhaErrCookingNotAllowed.
  ///
  /// In ar, this message translates to:
  /// **'الطبخ غير متاح في هذا اليوم، اختر يومًا آخر أو أزل الطبخ.'**
  String get adhaErrCookingNotAllowed;

  /// No description provided for @adhaErrSlotFull.
  ///
  /// In ar, this message translates to:
  /// **'اكتملت هذه الفترة، اختر فترة أخرى.'**
  String get adhaErrSlotFull;

  /// No description provided for @adhaNoCod.
  ///
  /// In ar, this message translates to:
  /// **'لا يتوفر الدفع عند الاستلام للأضاحي'**
  String get adhaNoCod;

  /// No description provided for @adhaServiceTitle.
  ///
  /// In ar, this message translates to:
  /// **'موسم الأضحى'**
  String get adhaServiceTitle;

  /// No description provided for @adhaServiceSubtitle.
  ///
  /// In ar, this message translates to:
  /// **'احجز أضحيتك واختر يوم الذبح'**
  String get adhaServiceSubtitle;

  /// No description provided for @adhaBannerTag.
  ///
  /// In ar, this message translates to:
  /// **'موسم الأضحى'**
  String get adhaBannerTag;

  /// No description provided for @adhaBannerTitle.
  ///
  /// In ar, this message translates to:
  /// **'احجز أضحيتك لعيد الأضحى {year}'**
  String adhaBannerTitle(int year);

  /// No description provided for @adhaBannerBody.
  ///
  /// In ar, this message translates to:
  /// **'اختر يوم الذبح وطريقة التقطيع ونوصلها لك'**
  String get adhaBannerBody;

  /// No description provided for @feedMarketTitle.
  ///
  /// In ar, this message translates to:
  /// **'سوق الأعلاف'**
  String get feedMarketTitle;

  /// No description provided for @feedMarketSubtitle.
  ///
  /// In ar, this message translates to:
  /// **'برسيم · شعير · مركّزات'**
  String get feedMarketSubtitle;

  /// No description provided for @feedJoin.
  ///
  /// In ar, this message translates to:
  /// **'{first} · {second}'**
  String feedJoin(String first, String second);

  /// No description provided for @feedKm.
  ///
  /// In ar, this message translates to:
  /// **'{km} كم'**
  String feedKm(String km);

  /// No description provided for @feedUnitBale.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{بالة} =2{بالة} few{بالات} many{بالة} other{بالة}}'**
  String feedUnitBale(int count);

  /// No description provided for @feedUnitTon.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{طن} =2{طن} few{طن} many{طن} other{طن}}'**
  String feedUnitTon(int count);

  /// No description provided for @feedUnitKg.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{كجم} =2{كجم} few{كجم} many{كجم} other{كجم}}'**
  String feedUnitKg(int count);

  /// No description provided for @feedUnitBag.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{كيس} =2{كيس} few{أكياس} many{كيسًا} other{كيس}}'**
  String feedUnitBag(int count);

  /// No description provided for @feedUnitWeight.
  ///
  /// In ar, this message translates to:
  /// **'{unit} {kg} كجم'**
  String feedUnitWeight(String unit, int kg);

  /// No description provided for @feedPerBale.
  ///
  /// In ar, this message translates to:
  /// **'للبالة'**
  String get feedPerBale;

  /// No description provided for @feedPerTon.
  ///
  /// In ar, this message translates to:
  /// **'للطن'**
  String get feedPerTon;

  /// No description provided for @feedPerKg.
  ///
  /// In ar, this message translates to:
  /// **'للكجم'**
  String get feedPerKg;

  /// No description provided for @feedPerBag.
  ///
  /// In ar, this message translates to:
  /// **'للكيس'**
  String get feedPerBag;

  /// No description provided for @feedPriceFor.
  ///
  /// In ar, this message translates to:
  /// **'{price} ر.س {per}'**
  String feedPriceFor(String price, String per);

  /// No description provided for @feedPricePerUnit.
  ///
  /// In ar, this message translates to:
  /// **'{price} ر.س / {unit}'**
  String feedPricePerUnit(String price, String unit);

  /// No description provided for @feedQuantityUnit.
  ///
  /// In ar, this message translates to:
  /// **'{quantity} {unit}'**
  String feedQuantityUnit(String quantity, String unit);

  /// No description provided for @feedTypeLabel.
  ///
  /// In ar, this message translates to:
  /// **'نوع العلف'**
  String get feedTypeLabel;

  /// No description provided for @feedCityLabel.
  ///
  /// In ar, this message translates to:
  /// **'المدينة'**
  String get feedCityLabel;

  /// No description provided for @feedCityRequired.
  ///
  /// In ar, this message translates to:
  /// **'اختر المدينة'**
  String get feedCityRequired;

  /// No description provided for @feedTypeRequired.
  ///
  /// In ar, this message translates to:
  /// **'اختر نوع العلف'**
  String get feedTypeRequired;

  /// No description provided for @feedUnitLabel.
  ///
  /// In ar, this message translates to:
  /// **'الوحدة'**
  String get feedUnitLabel;

  /// No description provided for @feedUnitRequired.
  ///
  /// In ar, this message translates to:
  /// **'اختر الوحدة'**
  String get feedUnitRequired;

  /// No description provided for @feedQuantityRequired.
  ///
  /// In ar, this message translates to:
  /// **'الكمية مطلوبة'**
  String get feedQuantityRequired;

  /// No description provided for @feedQuantityInvalid.
  ///
  /// In ar, this message translates to:
  /// **'أدخل كمية صحيحة'**
  String get feedQuantityInvalid;

  /// No description provided for @feedStatusActive.
  ///
  /// In ar, this message translates to:
  /// **'منشور'**
  String get feedStatusActive;

  /// No description provided for @feedStatusPaused.
  ///
  /// In ar, this message translates to:
  /// **'متوقف'**
  String get feedStatusPaused;

  /// No description provided for @feedStatusExpired.
  ///
  /// In ar, this message translates to:
  /// **'منتهي'**
  String get feedStatusExpired;

  /// No description provided for @feedStatusRemoved.
  ///
  /// In ar, this message translates to:
  /// **'محذوف من الإدارة'**
  String get feedStatusRemoved;

  /// No description provided for @feedStatusDeleted.
  ///
  /// In ar, this message translates to:
  /// **'محذوف'**
  String get feedStatusDeleted;

  /// No description provided for @feedStatusOpen.
  ///
  /// In ar, this message translates to:
  /// **'مفتوح'**
  String get feedStatusOpen;

  /// No description provided for @feedStatusClosed.
  ///
  /// In ar, this message translates to:
  /// **'مغلق'**
  String get feedStatusClosed;

  /// No description provided for @feedSellerPending.
  ///
  /// In ar, this message translates to:
  /// **'قيد المراجعة'**
  String get feedSellerPending;

  /// No description provided for @feedSellerRejected.
  ///
  /// In ar, this message translates to:
  /// **'مرفوض'**
  String get feedSellerRejected;

  /// No description provided for @feedVerifiedSeller.
  ///
  /// In ar, this message translates to:
  /// **'بائع معتمد'**
  String get feedVerifiedSeller;

  /// No description provided for @feedSellerBanned.
  ///
  /// In ar, this message translates to:
  /// **'محظور'**
  String get feedSellerBanned;

  /// No description provided for @feedRejectIncompleteInfo.
  ///
  /// In ar, this message translates to:
  /// **'البيانات ناقصة أو غير واضحة'**
  String get feedRejectIncompleteInfo;

  /// No description provided for @feedRejectInvalidRegistration.
  ///
  /// In ar, this message translates to:
  /// **'السجل التجاري غير صحيح'**
  String get feedRejectInvalidRegistration;

  /// No description provided for @feedRejectNotFeedBusiness.
  ///
  /// In ar, this message translates to:
  /// **'النشاط غير مناسب لسوق الأعلاف'**
  String get feedRejectNotFeedBusiness;

  /// No description provided for @feedReasonOther.
  ///
  /// In ar, this message translates to:
  /// **'سبب آخر'**
  String get feedReasonOther;

  /// No description provided for @feedRemovedProhibitedItem.
  ///
  /// In ar, this message translates to:
  /// **'منتج غير مسموح'**
  String get feedRemovedProhibitedItem;

  /// No description provided for @feedRemovedMisleading.
  ///
  /// In ar, this message translates to:
  /// **'سعر أو وصف مضلل'**
  String get feedRemovedMisleading;

  /// No description provided for @feedRemovedOffensive.
  ///
  /// In ar, this message translates to:
  /// **'محتوى مخالف أو مسيء'**
  String get feedRemovedOffensive;

  /// No description provided for @feedRemovedFraud.
  ///
  /// In ar, this message translates to:
  /// **'احتيال'**
  String get feedRemovedFraud;

  /// No description provided for @feedRemovedDuplicate.
  ///
  /// In ar, this message translates to:
  /// **'إعلان مكرر'**
  String get feedRemovedDuplicate;

  /// No description provided for @feedRejectReason.
  ///
  /// In ar, this message translates to:
  /// **'سبب الرفض: {reason}'**
  String feedRejectReason(String reason);

  /// No description provided for @feedRemovedReason.
  ///
  /// In ar, this message translates to:
  /// **'سبب الحذف: {reason}'**
  String feedRemovedReason(String reason);

  /// No description provided for @feedErrListingLimit.
  ///
  /// In ar, this message translates to:
  /// **'وصلت للحد الأقصى من الإعلانات ({max})'**
  String feedErrListingLimit(int max);

  /// No description provided for @feedErrBuyRequestLimit.
  ///
  /// In ar, this message translates to:
  /// **'وصلت للحد الأقصى من طلبات الشراء المفتوحة ({max})'**
  String feedErrBuyRequestLimit(int max);

  /// No description provided for @feedErrBanned.
  ///
  /// In ar, this message translates to:
  /// **'تم إيقافك من سوق الأعلاف'**
  String get feedErrBanned;

  /// No description provided for @feedErrTypeHidden.
  ///
  /// In ar, this message translates to:
  /// **'هذا النوع لم يعد متاحًا، اختر نوعًا آخر.'**
  String get feedErrTypeHidden;

  /// No description provided for @feedErrRequestClosed.
  ///
  /// In ar, this message translates to:
  /// **'انتهى هذا الطلب ولم يعد يقبل عروضًا.'**
  String get feedErrRequestClosed;

  /// No description provided for @feedErrAction.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تنفيذ الإجراء، حاول مرة أخرى.'**
  String get feedErrAction;

  /// No description provided for @feedSignInTitle.
  ///
  /// In ar, this message translates to:
  /// **'سجّل دخولك للمتابعة'**
  String get feedSignInTitle;

  /// No description provided for @feedSignInBody.
  ///
  /// In ar, this message translates to:
  /// **'سجّل دخولك لتراسل البائعين وتنشر إعلاناتك وطلباتك.'**
  String get feedSignInBody;

  /// No description provided for @feedNotSellerTitle.
  ///
  /// In ar, this message translates to:
  /// **'حسابك غير معتمد كبائع'**
  String get feedNotSellerTitle;

  /// No description provided for @feedApply.
  ///
  /// In ar, this message translates to:
  /// **'قدّم طلب التسجيل'**
  String get feedApply;

  /// No description provided for @feedBannedTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا يمكنك التسجيل كبائع'**
  String get feedBannedTitle;

  /// No description provided for @feedBannedBody.
  ///
  /// In ar, this message translates to:
  /// **'قُيّد حسابك بسبب مخالفات سابقة. تواصل مع الدعم لمراجعة الحالة.'**
  String get feedBannedBody;

  /// No description provided for @feedSellerBannedTitle.
  ///
  /// In ar, this message translates to:
  /// **'حسابك موقوف في سوق الأعلاف'**
  String get feedSellerBannedTitle;

  /// No description provided for @feedSellerBannedBody.
  ///
  /// In ar, this message translates to:
  /// **'لا يمكنك نشر إعلانات أو تعديلها أو الرد على الطلبات. تواصل مع الدعم لمراجعة الحالة.'**
  String get feedSellerBannedBody;

  /// No description provided for @feedSellerBannedNotice.
  ///
  /// In ar, this message translates to:
  /// **'حسابك موقوف في سوق الأعلاف. يمكنك الاطلاع على إعلاناتك وأسباب الحذف، وإيقافها أو حذفها فقط.'**
  String get feedSellerBannedNotice;

  /// No description provided for @feedLocPermTitle.
  ///
  /// In ar, this message translates to:
  /// **'تحديد موقع العلف'**
  String get feedLocPermTitle;

  /// No description provided for @feedLocPermBody.
  ///
  /// In ar, this message translates to:
  /// **'نستخدم موقعك لوضع الدبوس على مكان العلف، ويمكنك تحريكه بعد ذلك.'**
  String get feedLocPermBody;

  /// No description provided for @feedSearchHint.
  ///
  /// In ar, this message translates to:
  /// **'ابحث عن علف أو بائع'**
  String get feedSearchHint;

  /// No description provided for @feedNearbyListings.
  ///
  /// In ar, this message translates to:
  /// **'إعلانات قريبة منك'**
  String get feedNearbyListings;

  /// No description provided for @feedFilteredListings.
  ///
  /// In ar, this message translates to:
  /// **'إعلانات {type} في {city}'**
  String feedFilteredListings(String type, String city);

  /// No description provided for @feedTypeListings.
  ///
  /// In ar, this message translates to:
  /// **'إعلانات {type}'**
  String feedTypeListings(String type);

  /// No description provided for @feedCityListings.
  ///
  /// In ar, this message translates to:
  /// **'إعلانات في {city}'**
  String feedCityListings(String city);

  /// No description provided for @feedSearchResults.
  ///
  /// In ar, this message translates to:
  /// **'نتائج البحث'**
  String get feedSearchResults;

  /// No description provided for @feedBuyRequestsSection.
  ///
  /// In ar, this message translates to:
  /// **'طلبات شراء'**
  String get feedBuyRequestsSection;

  /// No description provided for @feedPostListing.
  ///
  /// In ar, this message translates to:
  /// **'انشر إعلانك'**
  String get feedPostListing;

  /// No description provided for @feedEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد إعلانات قريبة'**
  String get feedEmptyTitle;

  /// No description provided for @feedEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'لم نجد إعلانات أعلاف قرب موقعك. جرّب مدينة أخرى أو انشر طلب شراء.'**
  String get feedEmptyBody;

  /// No description provided for @feedErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الإعلانات'**
  String get feedErrorTitle;

  /// No description provided for @feedErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب إعلانات الأعلاف. حاول مرة أخرى.'**
  String get feedErrorBody;

  /// No description provided for @feedNoResults.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد نتائج'**
  String get feedNoResults;

  /// No description provided for @feedNoResultsBody.
  ///
  /// In ar, this message translates to:
  /// **'جرّب تغيير التصفية أو البحث بكلمة أخرى.'**
  String get feedNoResultsBody;

  /// No description provided for @feedFiltersTitle.
  ///
  /// In ar, this message translates to:
  /// **'تصفية الإعلانات'**
  String get feedFiltersTitle;

  /// No description provided for @feedFilterPrice.
  ///
  /// In ar, this message translates to:
  /// **'السعر'**
  String get feedFilterPrice;

  /// No description provided for @feedPriceUnder.
  ///
  /// In ar, this message translates to:
  /// **'أقل من {max} ر.س'**
  String feedPriceUnder(int max);

  /// No description provided for @feedPriceBetween.
  ///
  /// In ar, this message translates to:
  /// **'{min} – {max} ر.س'**
  String feedPriceBetween(int min, int max);

  /// No description provided for @feedPriceOver.
  ///
  /// In ar, this message translates to:
  /// **'أكثر من {min} ر.س'**
  String feedPriceOver(int min);

  /// No description provided for @feedDeliveryOnly.
  ///
  /// In ar, this message translates to:
  /// **'الإعلانات التي توفّر التوصيل فقط'**
  String get feedDeliveryOnly;

  /// No description provided for @feedClearFilters.
  ///
  /// In ar, this message translates to:
  /// **'مسح التصفية'**
  String get feedClearFilters;

  /// No description provided for @feedShowCount.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =0{لا توجد نتائج} =1{عرض إعلان واحد} =2{عرض إعلانين} few{عرض {count} إعلانات} many{عرض {count} إعلانًا} other{عرض {count} إعلان}}'**
  String feedShowCount(int count);

  /// No description provided for @feedCountError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر حساب عدد النتائج. تحقق من اتصالك.'**
  String get feedCountError;

  /// No description provided for @feedRequestsTitle.
  ///
  /// In ar, this message translates to:
  /// **'طلبات الشراء'**
  String get feedRequestsTitle;

  /// No description provided for @feedRequestCardTitle.
  ///
  /// In ar, this message translates to:
  /// **'مطلوب {quantity} {unit} {type}'**
  String feedRequestCardTitle(String quantity, String unit, String type);

  /// No description provided for @feedResponses.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =0{لا ردود} =1{رد واحد} =2{ردّان} few{{count} ردود} many{{count} ردًا} other{{count} رد}}'**
  String feedResponses(int count);

  /// No description provided for @feedCustomerFallback.
  ///
  /// In ar, this message translates to:
  /// **'عميل جزلة'**
  String get feedCustomerFallback;

  /// No description provided for @feedSendOffer.
  ///
  /// In ar, this message translates to:
  /// **'أرسل عرضك'**
  String get feedSendOffer;

  /// No description provided for @feedPostRequestCta.
  ///
  /// In ar, this message translates to:
  /// **'انشر طلب شراء'**
  String get feedPostRequestCta;

  /// No description provided for @feedPostBuyRequest.
  ///
  /// In ar, this message translates to:
  /// **'نشر طلب شراء'**
  String get feedPostBuyRequest;

  /// No description provided for @feedRequestsEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد طلبات شراء'**
  String get feedRequestsEmptyTitle;

  /// No description provided for @feedRequestsEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'لم ينشر أحد طلب شراء قرب موقعك بعد. كن أول من ينشر.'**
  String get feedRequestsEmptyBody;

  /// No description provided for @feedRequestsErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الطلبات'**
  String get feedRequestsErrorTitle;

  /// No description provided for @feedRequestsErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب طلبات الشراء. حاول مرة أخرى.'**
  String get feedRequestsErrorBody;

  /// No description provided for @feedRequestFormTitle.
  ///
  /// In ar, this message translates to:
  /// **'طلب شراء جديد'**
  String get feedRequestFormTitle;

  /// No description provided for @feedRequestFormHeading.
  ///
  /// In ar, this message translates to:
  /// **'اطلب العلف الذي تحتاجه'**
  String get feedRequestFormHeading;

  /// No description provided for @feedRequestFormSubtitle.
  ///
  /// In ar, this message translates to:
  /// **'يصلك رد البائعين القريبين في المحادثات.'**
  String get feedRequestFormSubtitle;

  /// No description provided for @feedRequestQuantityLabel.
  ///
  /// In ar, this message translates to:
  /// **'الكمية المطلوبة'**
  String get feedRequestQuantityLabel;

  /// No description provided for @feedRequestQuantityPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'مثال: 5'**
  String get feedRequestQuantityPlaceholder;

  /// No description provided for @feedRequestQuantityHint.
  ///
  /// In ar, this message translates to:
  /// **'عدد الوحدات التي تحتاجها'**
  String get feedRequestQuantityHint;

  /// No description provided for @feedBudgetLabel.
  ///
  /// In ar, this message translates to:
  /// **'الميزانية للوحدة (اختياري)'**
  String get feedBudgetLabel;

  /// No description provided for @feedBudgetPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'مثال: 1850.00'**
  String get feedBudgetPlaceholder;

  /// No description provided for @feedBudgetHint.
  ///
  /// In ar, this message translates to:
  /// **'يساعد البائعين على إرسال عرض مناسب'**
  String get feedBudgetHint;

  /// No description provided for @feedBudgetInvalid.
  ///
  /// In ar, this message translates to:
  /// **'أدخل مبلغًا صحيحًا'**
  String get feedBudgetInvalid;

  /// No description provided for @feedNeededByLabel.
  ///
  /// In ar, this message translates to:
  /// **'موعد الحاجة (اختياري)'**
  String get feedNeededByLabel;

  /// No description provided for @feedNeededByPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'اختر التاريخ'**
  String get feedNeededByPlaceholder;

  /// No description provided for @feedNeededByHint.
  ///
  /// In ar, this message translates to:
  /// **'خلال 60 يومًا من اليوم'**
  String get feedNeededByHint;

  /// No description provided for @feedDetailsLabel.
  ///
  /// In ar, this message translates to:
  /// **'تفاصيل إضافية'**
  String get feedDetailsLabel;

  /// No description provided for @feedDetailsPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'اكتب هنا'**
  String get feedDetailsPlaceholder;

  /// No description provided for @feedDetailsHint.
  ///
  /// In ar, this message translates to:
  /// **'مثل الجودة وموعد الاستلام'**
  String get feedDetailsHint;

  /// No description provided for @feedPostRequest.
  ///
  /// In ar, this message translates to:
  /// **'نشر الطلب'**
  String get feedPostRequest;

  /// No description provided for @feedRequestPosted.
  ///
  /// In ar, this message translates to:
  /// **'تم نشر طلبك'**
  String get feedRequestPosted;

  /// No description provided for @feedPostingPausedTitle.
  ///
  /// In ar, this message translates to:
  /// **'النشر موقوف مؤقتًا'**
  String get feedPostingPausedTitle;

  /// No description provided for @feedPostingPausedBody.
  ///
  /// In ar, this message translates to:
  /// **'أوقفنا نشر الطلبات في حسابك بسبب بلاغات. تواصل مع الدعم لمراجعة الحالة.'**
  String get feedPostingPausedBody;

  /// No description provided for @feedRequestDetailTitle.
  ///
  /// In ar, this message translates to:
  /// **'تفاصيل الطلب'**
  String get feedRequestDetailTitle;

  /// No description provided for @feedBudgetRow.
  ///
  /// In ar, this message translates to:
  /// **'الميزانية للوحدة'**
  String get feedBudgetRow;

  /// No description provided for @feedNeededByRow.
  ///
  /// In ar, this message translates to:
  /// **'موعد الحاجة'**
  String get feedNeededByRow;

  /// No description provided for @feedRequestUnavailableTitle.
  ///
  /// In ar, this message translates to:
  /// **'الطلب غير متاح'**
  String get feedRequestUnavailableTitle;

  /// No description provided for @feedRequestUnavailableBody.
  ///
  /// In ar, this message translates to:
  /// **'أغلقه صاحبه أو انتهت مدته. تصفّح طلبات أخرى.'**
  String get feedRequestUnavailableBody;

  /// No description provided for @feedBrowseRequests.
  ///
  /// In ar, this message translates to:
  /// **'تصفّح الطلبات'**
  String get feedBrowseRequests;

  /// No description provided for @feedMyRequestsTitle.
  ///
  /// In ar, this message translates to:
  /// **'طلباتي'**
  String get feedMyRequestsTitle;

  /// No description provided for @feedCloseRequest.
  ///
  /// In ar, this message translates to:
  /// **'إغلاق الطلب'**
  String get feedCloseRequest;

  /// No description provided for @feedListingTitle.
  ///
  /// In ar, this message translates to:
  /// **'تفاصيل الإعلان'**
  String get feedListingTitle;

  /// No description provided for @feedAvailable.
  ///
  /// In ar, this message translates to:
  /// **'متوفر'**
  String get feedAvailable;

  /// No description provided for @feedPerUnit.
  ///
  /// In ar, this message translates to:
  /// **'لكل {unit}'**
  String feedPerUnit(String unit);

  /// No description provided for @feedAvailableQuantity.
  ///
  /// In ar, this message translates to:
  /// **'الكمية المتاحة'**
  String get feedAvailableQuantity;

  /// No description provided for @feedMinOrder.
  ///
  /// In ar, this message translates to:
  /// **'الحد الأدنى للطلب'**
  String get feedMinOrder;

  /// No description provided for @feedDelivery.
  ///
  /// In ar, this message translates to:
  /// **'التوصيل'**
  String get feedDelivery;

  /// No description provided for @feedDeliveryYes.
  ///
  /// In ar, this message translates to:
  /// **'متاح'**
  String get feedDeliveryYes;

  /// No description provided for @feedDeliveryNo.
  ///
  /// In ar, this message translates to:
  /// **'غير متاح'**
  String get feedDeliveryNo;

  /// No description provided for @feedPostedAt.
  ///
  /// In ar, this message translates to:
  /// **'تاريخ النشر'**
  String get feedPostedAt;

  /// No description provided for @feedSellerSince.
  ///
  /// In ar, this message translates to:
  /// **'عضو منذ {month} · {city}'**
  String feedSellerSince(String month, String city);

  /// No description provided for @feedLocationDistance.
  ///
  /// In ar, this message translates to:
  /// **'الموقع: {city}، يبعد {km} كم عن موقعك'**
  String feedLocationDistance(String city, String km);

  /// No description provided for @feedLocationCity.
  ///
  /// In ar, this message translates to:
  /// **'الموقع: {city}'**
  String feedLocationCity(String city);

  /// No description provided for @feedReportListing.
  ///
  /// In ar, this message translates to:
  /// **'إبلاغ عن الإعلان'**
  String get feedReportListing;

  /// No description provided for @feedReportRequest.
  ///
  /// In ar, this message translates to:
  /// **'إبلاغ عن الطلب'**
  String get feedReportRequest;

  /// No description provided for @feedViewReplies.
  ///
  /// In ar, this message translates to:
  /// **'عرض الردود'**
  String get feedViewReplies;

  /// No description provided for @feedCall.
  ///
  /// In ar, this message translates to:
  /// **'اتصال'**
  String get feedCall;

  /// No description provided for @feedStartChat.
  ///
  /// In ar, this message translates to:
  /// **'ابدأ محادثة'**
  String get feedStartChat;

  /// No description provided for @feedYourListing.
  ///
  /// In ar, this message translates to:
  /// **'هذا إعلانك'**
  String get feedYourListing;

  /// No description provided for @feedSellerBlockedNotice.
  ///
  /// In ar, this message translates to:
  /// **'قمت بحظر هذا البائع، ولا يمكنك مراسلته.'**
  String get feedSellerBlockedNotice;

  /// No description provided for @feedUnblock.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء الحظر'**
  String get feedUnblock;

  /// No description provided for @feedListingRemovedTitle.
  ///
  /// In ar, this message translates to:
  /// **'الإعلان لم يعد متاحًا'**
  String get feedListingRemovedTitle;

  /// No description provided for @feedListingRemovedBody.
  ///
  /// In ar, this message translates to:
  /// **'حذفه البائع أو انتهت مدته. تصفّح إعلانات مشابهة.'**
  String get feedListingRemovedBody;

  /// No description provided for @feedListingAdminRemovedBody.
  ///
  /// In ar, this message translates to:
  /// **'أزالته الإدارة لمخالفته شروط سوق الأعلاف.'**
  String get feedListingAdminRemovedBody;

  /// No description provided for @feedListingGoneBody.
  ///
  /// In ar, this message translates to:
  /// **'تصفّح إعلانات مشابهة.'**
  String get feedListingGoneBody;

  /// No description provided for @feedListingUnavailableTitle.
  ///
  /// In ar, this message translates to:
  /// **'الإعلان غير متاح'**
  String get feedListingUnavailableTitle;

  /// No description provided for @feedListingUnavailableBody.
  ///
  /// In ar, this message translates to:
  /// **'أوقفه البائع أو انتهت مدته. تصفّح إعلانات مشابهة.'**
  String get feedListingUnavailableBody;

  /// No description provided for @feedBrowseListings.
  ///
  /// In ar, this message translates to:
  /// **'تصفّح الإعلانات'**
  String get feedBrowseListings;

  /// No description provided for @feedListingErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الإعلان'**
  String get feedListingErrorTitle;

  /// No description provided for @feedListingErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب تفاصيل الإعلان. حاول مرة أخرى.'**
  String get feedListingErrorBody;

  /// No description provided for @feedPostTitle.
  ///
  /// In ar, this message translates to:
  /// **'نشر إعلان'**
  String get feedPostTitle;

  /// No description provided for @feedEditTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعديل الإعلان'**
  String get feedEditTitle;

  /// No description provided for @feedPhotosLabel.
  ///
  /// In ar, this message translates to:
  /// **'صور الإعلان (حتى {max})'**
  String feedPhotosLabel(int max);

  /// No description provided for @feedAddPhoto.
  ///
  /// In ar, this message translates to:
  /// **'أضف صورة'**
  String get feedAddPhoto;

  /// No description provided for @feedPhotosRequired.
  ///
  /// In ar, this message translates to:
  /// **'أضف صورة واحدة على الأقل'**
  String get feedPhotosRequired;

  /// No description provided for @feedTitleLabel.
  ///
  /// In ar, this message translates to:
  /// **'عنوان الإعلان'**
  String get feedTitleLabel;

  /// No description provided for @feedTitlePlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'مثال: برسيم حجازي درجة أولى'**
  String get feedTitlePlaceholder;

  /// No description provided for @feedTitleHint.
  ///
  /// In ar, this message translates to:
  /// **'اذكر النوع والجودة'**
  String get feedTitleHint;

  /// No description provided for @feedTitleInvalid.
  ///
  /// In ar, this message translates to:
  /// **'اكتب عنوانًا من 3 إلى 80 حرفًا'**
  String get feedTitleInvalid;

  /// No description provided for @feedDescriptionLabel.
  ///
  /// In ar, this message translates to:
  /// **'الوصف (اختياري)'**
  String get feedDescriptionLabel;

  /// No description provided for @feedDescriptionPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'اكتب حالة العلف وطريقة الاستلام'**
  String get feedDescriptionPlaceholder;

  /// No description provided for @feedQuantityPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'مثال: 120'**
  String get feedQuantityPlaceholder;

  /// No description provided for @feedQuantityHint.
  ///
  /// In ar, this message translates to:
  /// **'عدد الوحدات المتاحة للبيع'**
  String get feedQuantityHint;

  /// No description provided for @feedMinOrderLabel.
  ///
  /// In ar, this message translates to:
  /// **'الحد الأدنى للطلب (اختياري)'**
  String get feedMinOrderLabel;

  /// No description provided for @feedMinOrderPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'مثال: 10'**
  String get feedMinOrderPlaceholder;

  /// No description provided for @feedMinOrderInvalid.
  ///
  /// In ar, this message translates to:
  /// **'الحد الأدنى من 1 إلى الكمية المتاحة'**
  String get feedMinOrderInvalid;

  /// No description provided for @feedUnitWeightLabel.
  ///
  /// In ar, this message translates to:
  /// **'وزن الوحدة بالكجم (اختياري)'**
  String get feedUnitWeightLabel;

  /// No description provided for @feedUnitWeightPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'مثال: 20'**
  String get feedUnitWeightPlaceholder;

  /// No description provided for @feedUnitWeightHint.
  ///
  /// In ar, this message translates to:
  /// **'نحسب منه سعر الكيلو للمشتري'**
  String get feedUnitWeightHint;

  /// No description provided for @feedUnitWeightInvalid.
  ///
  /// In ar, this message translates to:
  /// **'أدخل وزنًا من 1 إلى 2000 كجم'**
  String get feedUnitWeightInvalid;

  /// No description provided for @feedPriceLabel.
  ///
  /// In ar, this message translates to:
  /// **'السعر لكل وحدة (ر.س)'**
  String get feedPriceLabel;

  /// No description provided for @feedPricePlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'مثال: 38.00'**
  String get feedPricePlaceholder;

  /// No description provided for @feedPriceHint.
  ///
  /// In ar, this message translates to:
  /// **'السعر بالريال السعودي'**
  String get feedPriceHint;

  /// No description provided for @feedPriceRequired.
  ///
  /// In ar, this message translates to:
  /// **'السعر مطلوب'**
  String get feedPriceRequired;

  /// No description provided for @feedPriceInvalid.
  ///
  /// In ar, this message translates to:
  /// **'أدخل سعرًا صحيحًا'**
  String get feedPriceInvalid;

  /// No description provided for @feedLocationLabel.
  ///
  /// In ar, this message translates to:
  /// **'موقع العلف'**
  String get feedLocationLabel;

  /// No description provided for @feedLocationPick.
  ///
  /// In ar, this message translates to:
  /// **'حدّد الموقع على الخريطة'**
  String get feedLocationPick;

  /// No description provided for @feedLocationRequired.
  ///
  /// In ar, this message translates to:
  /// **'حدّد موقع العلف على الخريطة'**
  String get feedLocationRequired;

  /// No description provided for @feedOffersDelivery.
  ///
  /// In ar, this message translates to:
  /// **'أوفّر التوصيل'**
  String get feedOffersDelivery;

  /// No description provided for @feedDeliveryNotesLabel.
  ///
  /// In ar, this message translates to:
  /// **'تفاصيل التوصيل (اختياري)'**
  String get feedDeliveryNotesLabel;

  /// No description provided for @feedDeliveryNotesPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'مثال: داخل الخرج والرياض'**
  String get feedDeliveryNotesPlaceholder;

  /// No description provided for @feedPublish.
  ///
  /// In ar, this message translates to:
  /// **'نشر الإعلان'**
  String get feedPublish;

  /// No description provided for @feedSaveChanges.
  ///
  /// In ar, this message translates to:
  /// **'حفظ التعديلات'**
  String get feedSaveChanges;

  /// No description provided for @feedListingPublished.
  ///
  /// In ar, this message translates to:
  /// **'تم نشر إعلانك'**
  String get feedListingPublished;

  /// No description provided for @feedChangesSaved.
  ///
  /// In ar, this message translates to:
  /// **'تم حفظ التعديلات'**
  String get feedChangesSaved;

  /// No description provided for @feedNotSellerPostBody.
  ///
  /// In ar, this message translates to:
  /// **'قدّم طلب التسجيل كبائع أعلاف، وبعد موافقة الإدارة تنشر إعلاناتك.'**
  String get feedNotSellerPostBody;

  /// No description provided for @feedNotSellerListingsBody.
  ///
  /// In ar, this message translates to:
  /// **'قدّم طلب التسجيل كبائع أعلاف لتتمكن من نشر إعلاناتك.'**
  String get feedNotSellerListingsBody;

  /// No description provided for @feedSellerTitle.
  ///
  /// In ar, this message translates to:
  /// **'التسجيل كبائع'**
  String get feedSellerTitle;

  /// No description provided for @feedSellerHeading.
  ///
  /// In ar, this message translates to:
  /// **'سجّل كبائع أعلاف'**
  String get feedSellerHeading;

  /// No description provided for @feedSellerIntro.
  ///
  /// In ar, this message translates to:
  /// **'تراجع الإدارة بيانات نشاطك قبل نشر أي إعلان.'**
  String get feedSellerIntro;

  /// No description provided for @feedBusinessNameLabel.
  ///
  /// In ar, this message translates to:
  /// **'اسم النشاط'**
  String get feedBusinessNameLabel;

  /// No description provided for @feedBusinessNamePlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'مثال: مؤسسة الواحة للأعلاف'**
  String get feedBusinessNamePlaceholder;

  /// No description provided for @feedBusinessNameHint.
  ///
  /// In ar, this message translates to:
  /// **'كما هو في السجل التجاري'**
  String get feedBusinessNameHint;

  /// No description provided for @feedBusinessNameRequired.
  ///
  /// In ar, this message translates to:
  /// **'اسم النشاط مطلوب'**
  String get feedBusinessNameRequired;

  /// No description provided for @feedCrLabel.
  ///
  /// In ar, this message translates to:
  /// **'رقم السجل التجاري (اختياري)'**
  String get feedCrLabel;

  /// No description provided for @feedCrPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'10 أرقام'**
  String get feedCrPlaceholder;

  /// No description provided for @feedCrHint.
  ///
  /// In ar, this message translates to:
  /// **'رقم السجل المكوّن من 10 أرقام'**
  String get feedCrHint;

  /// No description provided for @feedCrInvalid.
  ///
  /// In ar, this message translates to:
  /// **'أدخل رقم سجل صحيح من 10 أرقام'**
  String get feedCrInvalid;

  /// No description provided for @feedSellerTypesLabel.
  ///
  /// In ar, this message translates to:
  /// **'أنواع الأعلاف التي تبيعها'**
  String get feedSellerTypesLabel;

  /// No description provided for @feedSellerTypesRequired.
  ///
  /// In ar, this message translates to:
  /// **'اختر نوعًا واحدًا على الأقل'**
  String get feedSellerTypesRequired;

  /// No description provided for @feedCrPhotoLabel.
  ///
  /// In ar, this message translates to:
  /// **'صورة السجل التجاري (اختياري)'**
  String get feedCrPhotoLabel;

  /// No description provided for @feedCrUpload.
  ///
  /// In ar, this message translates to:
  /// **'ارفع صورة السجل'**
  String get feedCrUpload;

  /// No description provided for @feedFileInfo.
  ///
  /// In ar, this message translates to:
  /// **'{name} · {size} ميجابايت'**
  String feedFileInfo(String name, String size);

  /// No description provided for @feedSendApplication.
  ///
  /// In ar, this message translates to:
  /// **'إرسال الطلب'**
  String get feedSendApplication;

  /// No description provided for @feedPendingTitle.
  ///
  /// In ar, this message translates to:
  /// **'طلبك قيد المراجعة'**
  String get feedPendingTitle;

  /// No description provided for @feedPendingBody.
  ///
  /// In ar, this message translates to:
  /// **'تراجع الإدارة بيانات نشاطك خلال يومي عمل، ونخطرك عند الموافقة.'**
  String get feedPendingBody;

  /// No description provided for @feedBackToMarket.
  ///
  /// In ar, this message translates to:
  /// **'العودة لسوق الأعلاف'**
  String get feedBackToMarket;

  /// No description provided for @feedRejectedTitle.
  ///
  /// In ar, this message translates to:
  /// **'لم نتمكن من اعتماد طلبك'**
  String get feedRejectedTitle;

  /// No description provided for @feedApplyAgain.
  ///
  /// In ar, this message translates to:
  /// **'تعديل الطلب'**
  String get feedApplyAgain;

  /// No description provided for @feedRejectedNext.
  ///
  /// In ar, this message translates to:
  /// **'أعد رفع صورة أوضح ثم أرسل الطلب.'**
  String get feedRejectedNext;

  /// No description provided for @feedMyListingsTitle.
  ///
  /// In ar, this message translates to:
  /// **'إعلاناتي'**
  String get feedMyListingsTitle;

  /// No description provided for @feedTabActive.
  ///
  /// In ar, this message translates to:
  /// **'منشورة ({count})'**
  String feedTabActive(int count);

  /// No description provided for @feedTabPaused.
  ///
  /// In ar, this message translates to:
  /// **'متوقفة ({count})'**
  String feedTabPaused(int count);

  /// No description provided for @feedTabExpired.
  ///
  /// In ar, this message translates to:
  /// **'منتهية ({count})'**
  String feedTabExpired(int count);

  /// No description provided for @feedTabRemoved.
  ///
  /// In ar, this message translates to:
  /// **'محذوفة ({count})'**
  String feedTabRemoved(int count);

  /// No description provided for @feedTabEmpty.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد إعلانات هنا'**
  String get feedTabEmpty;

  /// No description provided for @feedViews.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =0{0 مشاهدة} =1{مشاهدة واحدة} =2{مشاهدتان} few{{count} مشاهدات} many{{count} مشاهدة} other{{count} مشاهدة}}'**
  String feedViews(int count);

  /// No description provided for @feedConversations.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =0{لا محادثات} =1{محادثة واحدة} =2{محادثتان} few{{count} محادثات} many{{count} محادثة} other{{count} محادثة}}'**
  String feedConversations(int count);

  /// No description provided for @feedExpiresOn.
  ///
  /// In ar, this message translates to:
  /// **'ينتهي {date}'**
  String feedExpiresOn(String date);

  /// No description provided for @feedExpiredOn.
  ///
  /// In ar, this message translates to:
  /// **'انتهى {date}'**
  String feedExpiredOn(String date);

  /// No description provided for @feedActionEdit.
  ///
  /// In ar, this message translates to:
  /// **'تعديل'**
  String get feedActionEdit;

  /// No description provided for @feedActionPause.
  ///
  /// In ar, this message translates to:
  /// **'إيقاف'**
  String get feedActionPause;

  /// No description provided for @feedActionResume.
  ///
  /// In ar, this message translates to:
  /// **'استئناف'**
  String get feedActionResume;

  /// No description provided for @feedActionRenew.
  ///
  /// In ar, this message translates to:
  /// **'تجديد'**
  String get feedActionRenew;

  /// No description provided for @feedDeleteTitle.
  ///
  /// In ar, this message translates to:
  /// **'حذف الإعلان؟'**
  String get feedDeleteTitle;

  /// No description provided for @feedDeleteBody.
  ///
  /// In ar, this message translates to:
  /// **'سيختفي الإعلان من السوق نهائيًا، ولا يمكن التراجع عن ذلك.'**
  String get feedDeleteBody;

  /// No description provided for @feedPausedToast.
  ///
  /// In ar, this message translates to:
  /// **'تم إيقاف الإعلان'**
  String get feedPausedToast;

  /// No description provided for @feedResumedToast.
  ///
  /// In ar, this message translates to:
  /// **'تم استئناف الإعلان'**
  String get feedResumedToast;

  /// No description provided for @feedRenewedToast.
  ///
  /// In ar, this message translates to:
  /// **'تم تجديد الإعلان'**
  String get feedRenewedToast;

  /// No description provided for @feedDeletedToast.
  ///
  /// In ar, this message translates to:
  /// **'تم حذف الإعلان'**
  String get feedDeletedToast;

  /// No description provided for @feedNewListing.
  ///
  /// In ar, this message translates to:
  /// **'إعلان جديد'**
  String get feedNewListing;

  /// No description provided for @feedMyEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لم تنشر أي إعلان بعد'**
  String get feedMyEmptyTitle;

  /// No description provided for @feedMyEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'انشر أول إعلان لعلفك ليصل إلى المشترين القريبين منك.'**
  String get feedMyEmptyBody;

  /// No description provided for @feedMyErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل إعلاناتك'**
  String get feedMyErrorTitle;

  /// No description provided for @feedFormErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل النموذج'**
  String get feedFormErrorTitle;

  /// No description provided for @feedSellerNotesLabel.
  ///
  /// In ar, this message translates to:
  /// **'ملاحظات (اختياري)'**
  String get feedSellerNotesLabel;

  /// No description provided for @feedSellerNotesPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'أي معلومات تساعدنا في مراجعة طلبك'**
  String get feedSellerNotesPlaceholder;

  /// No description provided for @feedReqTabOpen.
  ///
  /// In ar, this message translates to:
  /// **'مفتوحة'**
  String get feedReqTabOpen;

  /// No description provided for @feedReqTabClosed.
  ///
  /// In ar, this message translates to:
  /// **'مغلقة'**
  String get feedReqTabClosed;

  /// No description provided for @feedReqTabExpired.
  ///
  /// In ar, this message translates to:
  /// **'منتهية'**
  String get feedReqTabExpired;

  /// No description provided for @feedReqTabRemoved.
  ///
  /// In ar, this message translates to:
  /// **'محذوفة'**
  String get feedReqTabRemoved;

  /// No description provided for @feedRequestsTabEmpty.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد طلبات هنا'**
  String get feedRequestsTabEmpty;

  /// No description provided for @feedCloseRequestBody.
  ///
  /// In ar, this message translates to:
  /// **'لن يظهر طلبك للبائعين ولن يستقبل عروضًا جديدة.'**
  String get feedCloseRequestBody;

  /// No description provided for @feedRequestClosedToast.
  ///
  /// In ar, this message translates to:
  /// **'تم إغلاق الطلب'**
  String get feedRequestClosedToast;

  /// No description provided for @feedCityOther.
  ///
  /// In ar, this message translates to:
  /// **'مدينة أخرى'**
  String get feedCityOther;

  /// No description provided for @feedCityOtherLabel.
  ///
  /// In ar, this message translates to:
  /// **'اسم المدينة'**
  String get feedCityOtherLabel;

  /// No description provided for @feedCityInvalid.
  ///
  /// In ar, this message translates to:
  /// **'أدخل اسم مدينة من 2 إلى 50 حرفًا'**
  String get feedCityInvalid;

  /// No description provided for @feedListingSellerBannedTitle.
  ///
  /// In ar, this message translates to:
  /// **'هذا البائع محظور'**
  String get feedListingSellerBannedTitle;

  /// No description provided for @feedListingSellerBannedBody.
  ///
  /// In ar, this message translates to:
  /// **'أوقفت الإدارة هذا البائع، فلا يمكن عرض إعلاناته. تصفّح إعلانات مشابهة.'**
  String get feedListingSellerBannedBody;

  /// No description provided for @menuFeedRequests.
  ///
  /// In ar, this message translates to:
  /// **'طلباتي في سوق الأعلاف'**
  String get menuFeedRequests;

  /// No description provided for @feedMyErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب إعلاناتك. حاول مرة أخرى.'**
  String get feedMyErrorBody;

  /// No description provided for @chatTitle.
  ///
  /// In ar, this message translates to:
  /// **'المحادثات'**
  String get chatTitle;

  /// No description provided for @chatServiceSubtitle.
  ///
  /// In ar, this message translates to:
  /// **'رسائلك مع بائعي الأعلاف'**
  String get chatServiceSubtitle;

  /// No description provided for @chatEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد محادثات بعد'**
  String get chatEmptyTitle;

  /// No description provided for @chatEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'ابدأ محادثة من صفحة أي إعلان لتسأل البائع عن الكمية والتوصيل.'**
  String get chatEmptyBody;

  /// No description provided for @chatEmptyAction.
  ///
  /// In ar, this message translates to:
  /// **'تصفّح الإعلانات'**
  String get chatEmptyAction;

  /// No description provided for @chatRepliesTitle.
  ///
  /// In ar, this message translates to:
  /// **'ردود البائعين'**
  String get chatRepliesTitle;

  /// No description provided for @chatRepliesEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد ردود بعد'**
  String get chatRepliesEmptyTitle;

  /// No description provided for @chatRepliesEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'يظهر هنا كل بائع يرد على طلبك.'**
  String get chatRepliesEmptyBody;

  /// No description provided for @chatListErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل المحادثات'**
  String get chatListErrorTitle;

  /// No description provided for @chatListErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب محادثاتك. حاول مرة أخرى.'**
  String get chatListErrorBody;

  /// No description provided for @chatSignInTitle.
  ///
  /// In ar, this message translates to:
  /// **'سجّل الدخول لعرض محادثاتك'**
  String get chatSignInTitle;

  /// No description provided for @chatSignInBody.
  ///
  /// In ar, this message translates to:
  /// **'تحتاج إلى حساب لمراسلة البائعين والمشترين.'**
  String get chatSignInBody;

  /// No description provided for @chatUnknownUser.
  ///
  /// In ar, this message translates to:
  /// **'مستخدم جزلة'**
  String get chatUnknownUser;

  /// No description provided for @chatPhoto.
  ///
  /// In ar, this message translates to:
  /// **'صورة'**
  String get chatPhoto;

  /// No description provided for @chatUnreadCount.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{رسالة غير مقروءة} =2{رسالتان غير مقروءتين} few{{count} رسائل غير مقروءة} many{{count} رسالة غير مقروءة} other{{count} رسالة غير مقروءة}}'**
  String chatUnreadCount(int count);

  /// No description provided for @chatListingRemoved.
  ///
  /// In ar, this message translates to:
  /// **'إعلان محذوف'**
  String get chatListingRemoved;

  /// No description provided for @chatRequestRemoved.
  ///
  /// In ar, this message translates to:
  /// **'طلب محذوف'**
  String get chatRequestRemoved;

  /// No description provided for @chatWanted.
  ///
  /// In ar, this message translates to:
  /// **'مطلوب {quantity} {type}'**
  String chatWanted(String quantity, String type);

  /// No description provided for @chatQuantityBale.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{بالة واحدة} =2{بالتان} few{{count} بالات} many{{count} بالة} other{{count} بالة}}'**
  String chatQuantityBale(int count);

  /// No description provided for @chatQuantityBag.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{كيس واحد} =2{كيسان} few{{count} أكياس} many{{count} كيسًا} other{{count} كيس}}'**
  String chatQuantityBag(int count);

  /// No description provided for @chatQuantityTon.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{طن واحد} =2{طنان} few{{count} أطنان} many{{count} طنًا} other{{count} طن}}'**
  String chatQuantityTon(int count);

  /// No description provided for @chatQuantityKg.
  ///
  /// In ar, this message translates to:
  /// **'{count} كجم'**
  String chatQuantityKg(int count);

  /// No description provided for @chatUnitBale.
  ///
  /// In ar, this message translates to:
  /// **'بالة'**
  String get chatUnitBale;

  /// No description provided for @chatUnitBag.
  ///
  /// In ar, this message translates to:
  /// **'كيس'**
  String get chatUnitBag;

  /// No description provided for @chatUnitTon.
  ///
  /// In ar, this message translates to:
  /// **'طن'**
  String get chatUnitTon;

  /// No description provided for @chatUnitKg.
  ///
  /// In ar, this message translates to:
  /// **'كجم'**
  String get chatUnitKg;

  /// No description provided for @chatUnitWeight.
  ///
  /// In ar, this message translates to:
  /// **'{unit} {weight} كجم'**
  String chatUnitWeight(String unit, int weight);

  /// No description provided for @chatPricePerUnit.
  ///
  /// In ar, this message translates to:
  /// **'{price} / {unit}'**
  String chatPricePerUnit(String price, String unit);

  /// No description provided for @chatPlaceholder.
  ///
  /// In ar, this message translates to:
  /// **'اكتب رسالتك'**
  String get chatPlaceholder;

  /// No description provided for @chatSend.
  ///
  /// In ar, this message translates to:
  /// **'إرسال'**
  String get chatSend;

  /// No description provided for @chatAttach.
  ///
  /// In ar, this message translates to:
  /// **'إرفاق صورة'**
  String get chatAttach;

  /// No description provided for @chatOptions.
  ///
  /// In ar, this message translates to:
  /// **'خيارات المحادثة'**
  String get chatOptions;

  /// No description provided for @chatFailed.
  ///
  /// In ar, this message translates to:
  /// **'لم تُرسل الرسالة · أعد المحاولة'**
  String get chatFailed;

  /// No description provided for @chatUploading.
  ///
  /// In ar, this message translates to:
  /// **'جارٍ الرفع…'**
  String get chatUploading;

  /// No description provided for @chatSending.
  ///
  /// In ar, this message translates to:
  /// **'جارٍ الإرسال…'**
  String get chatSending;

  /// No description provided for @chatWaiting.
  ///
  /// In ar, this message translates to:
  /// **'بانتظار الاتصال…'**
  String get chatWaiting;

  /// No description provided for @chatStatusSent.
  ///
  /// In ar, this message translates to:
  /// **'تم الإرسال'**
  String get chatStatusSent;

  /// No description provided for @chatStatusRead.
  ///
  /// In ar, this message translates to:
  /// **'تمت القراءة'**
  String get chatStatusRead;

  /// No description provided for @chatImageLabel.
  ///
  /// In ar, this message translates to:
  /// **'صورة'**
  String get chatImageLabel;

  /// No description provided for @chatImageFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الصورة'**
  String get chatImageFailed;

  /// No description provided for @chatPhotoGone.
  ///
  /// In ar, this message translates to:
  /// **'لم تعد الصورة موجودة على جهازك. أرفقها من جديد.'**
  String get chatPhotoGone;

  /// No description provided for @chatStartTitle.
  ///
  /// In ar, this message translates to:
  /// **'ابدأ المحادثة'**
  String get chatStartTitle;

  /// No description provided for @chatStartBody.
  ///
  /// In ar, this message translates to:
  /// **'اسأل البائع عن الكمية أو موعد التسليم. الرسائل تبقى داخل جزلة.'**
  String get chatStartBody;

  /// No description provided for @chatStartBodyRequest.
  ///
  /// In ar, this message translates to:
  /// **'أخبر المشتري بالكمية المتوفرة لديك والسعر وموعد التسليم. الرسائل تبقى داخل جزلة.'**
  String get chatStartBodyRequest;

  /// No description provided for @chatStartAction.
  ///
  /// In ar, this message translates to:
  /// **'اسأل عن التوفر'**
  String get chatStartAction;

  /// No description provided for @chatStartMessage.
  ///
  /// In ar, this message translates to:
  /// **'السلام عليكم، هل ما زال متوفرًا؟'**
  String get chatStartMessage;

  /// No description provided for @chatErrorTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل المحادثة'**
  String get chatErrorTitle;

  /// No description provided for @chatErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'حدث خطأ أثناء جلب الرسائل. حاول مرة أخرى.'**
  String get chatErrorBody;

  /// No description provided for @chatNotFoundTitle.
  ///
  /// In ar, this message translates to:
  /// **'المحادثة غير موجودة'**
  String get chatNotFoundTitle;

  /// No description provided for @chatNotFoundBody.
  ///
  /// In ar, this message translates to:
  /// **'قد تكون حُذفت أو تخص حسابًا آخر.'**
  String get chatNotFoundBody;

  /// No description provided for @chatBlockedByMe.
  ///
  /// In ar, this message translates to:
  /// **'قمت بحظر هذا المستخدم، ولا يمكنك مراسلته.'**
  String get chatBlockedByMe;

  /// No description provided for @chatUnblock.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء الحظر'**
  String get chatUnblock;

  /// No description provided for @chatBlockedMe.
  ///
  /// In ar, this message translates to:
  /// **'لا يمكنك إرسال رسائل في هذه المحادثة'**
  String get chatBlockedMe;

  /// No description provided for @chatBanned.
  ///
  /// In ar, this message translates to:
  /// **'حسابك موقوف من سوق الأعلاف، ولا يمكنك إرسال رسائل.'**
  String get chatBanned;

  /// No description provided for @chatListingGone.
  ///
  /// In ar, this message translates to:
  /// **'هذا الإعلان لم يعد متاحًا. المحادثة للقراءة فقط.'**
  String get chatListingGone;

  /// No description provided for @chatRequestGone.
  ///
  /// In ar, this message translates to:
  /// **'هذا الطلب لم يعد متاحًا. المحادثة للقراءة فقط.'**
  String get chatRequestGone;

  /// No description provided for @chatAccountGone.
  ///
  /// In ar, this message translates to:
  /// **'هذا الحساب غير متاح'**
  String get chatAccountGone;

  /// No description provided for @chatReportOption.
  ///
  /// In ar, this message translates to:
  /// **'إبلاغ عن المحادثة'**
  String get chatReportOption;

  /// No description provided for @chatBlockOption.
  ///
  /// In ar, this message translates to:
  /// **'حظر المستخدم'**
  String get chatBlockOption;

  /// No description provided for @chatBlockTitle.
  ///
  /// In ar, this message translates to:
  /// **'حظر هذا المستخدم؟'**
  String get chatBlockTitle;

  /// No description provided for @chatBlockBody.
  ///
  /// In ar, this message translates to:
  /// **'لن يتمكن من مراسلتك، ولن ترى رسائله وإعلاناته. يمكنك إلغاء الحظر لاحقًا من المحادثة.'**
  String get chatBlockBody;

  /// No description provided for @chatBlockConfirm.
  ///
  /// In ar, this message translates to:
  /// **'حظر'**
  String get chatBlockConfirm;

  /// No description provided for @chatBlockFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر حظر المستخدم. حاول مرة أخرى.'**
  String get chatBlockFailed;

  /// No description provided for @chatUnblockFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر إلغاء الحظر. حاول مرة أخرى.'**
  String get chatUnblockFailed;

  /// No description provided for @chatReportTitle.
  ///
  /// In ar, this message translates to:
  /// **'الإبلاغ عن المحادثة'**
  String get chatReportTitle;

  /// No description provided for @chatReportListingTitle.
  ///
  /// In ar, this message translates to:
  /// **'الإبلاغ عن الإعلان'**
  String get chatReportListingTitle;

  /// No description provided for @chatReportRequestTitle.
  ///
  /// In ar, this message translates to:
  /// **'الإبلاغ عن الطلب'**
  String get chatReportRequestTitle;

  /// No description provided for @chatReportWhy.
  ///
  /// In ar, this message translates to:
  /// **'لماذا تبلّغ؟'**
  String get chatReportWhy;

  /// No description provided for @chatReportOffensive.
  ///
  /// In ar, this message translates to:
  /// **'محتوى مخالف أو مسيء'**
  String get chatReportOffensive;

  /// No description provided for @chatReportFraud.
  ///
  /// In ar, this message translates to:
  /// **'احتيال أو سعر مضلل'**
  String get chatReportFraud;

  /// No description provided for @chatReportHarassment.
  ///
  /// In ar, this message translates to:
  /// **'إزعاج أو تحرش'**
  String get chatReportHarassment;

  /// No description provided for @chatReportOther.
  ///
  /// In ar, this message translates to:
  /// **'سبب آخر'**
  String get chatReportOther;

  /// No description provided for @chatReportSend.
  ///
  /// In ar, this message translates to:
  /// **'إرسال البلاغ'**
  String get chatReportSend;

  /// No description provided for @chatReportFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر إرسال البلاغ. تحقق من اتصالك وحاول مرة أخرى.'**
  String get chatReportFailed;

  /// No description provided for @chatReportSentTitle.
  ///
  /// In ar, this message translates to:
  /// **'وصل بلاغك'**
  String get chatReportSentTitle;

  /// No description provided for @chatReportSentBody.
  ///
  /// In ar, this message translates to:
  /// **'سنراجع المحادثة خلال 24 ساعة. يمكنك أيضًا حظر المستخدم من قائمة الخيارات.'**
  String get chatReportSentBody;

  /// No description provided for @chatReportSentListingBody.
  ///
  /// In ar, this message translates to:
  /// **'سنراجع الإعلان خلال 24 ساعة.'**
  String get chatReportSentListingBody;

  /// No description provided for @chatReportSentRequestBody.
  ///
  /// In ar, this message translates to:
  /// **'سنراجع الطلب خلال 24 ساعة.'**
  String get chatReportSentRequestBody;

  /// No description provided for @chatReportDone.
  ///
  /// In ar, this message translates to:
  /// **'تم'**
  String get chatReportDone;

  /// No description provided for @animalDetailTitle.
  ///
  /// In ar, this message translates to:
  /// **'تفاصيل الحيوان'**
  String get animalDetailTitle;

  /// No description provided for @animalName.
  ///
  /// In ar, this message translates to:
  /// **'{name} · {tag}'**
  String animalName(String name, String tag);

  /// No description provided for @animalAge.
  ///
  /// In ar, this message translates to:
  /// **'{months, plural, =0{أقل من شهر} =1{شهر واحد} =2{شهران} few{{months} أشهر} many{{months} شهرًا} other{{months} شهر}}'**
  String animalAge(int months);

  /// No description provided for @animalAged.
  ///
  /// In ar, this message translates to:
  /// **'{months, plural, =0{عمر أقل من شهر} =1{عمر شهر} =2{عمر شهرين} few{عمر {months} أشهر} many{عمر {months} شهرًا} other{عمر {months} شهر}}'**
  String animalAged(int months);

  /// No description provided for @animalStatusReserved.
  ///
  /// In ar, this message translates to:
  /// **'عربون مستحق'**
  String get animalStatusReserved;

  /// No description provided for @animalStatusDepositPaid.
  ///
  /// In ar, this message translates to:
  /// **'عربون مدفوع'**
  String get animalStatusDepositPaid;

  /// No description provided for @animalStatusScheduled.
  ///
  /// In ar, this message translates to:
  /// **'مجدول: {date}'**
  String animalStatusScheduled(String date);

  /// No description provided for @animalStatusScheduledNoDay.
  ///
  /// In ar, this message translates to:
  /// **'مجدول'**
  String get animalStatusScheduledNoDay;

  /// No description provided for @animalStatusLinked.
  ///
  /// In ar, this message translates to:
  /// **'مرتبط بطلب مناسبة'**
  String get animalStatusLinked;

  /// No description provided for @animalStatusSlaughtered.
  ///
  /// In ar, this message translates to:
  /// **'تم الذبح'**
  String get animalStatusSlaughtered;

  /// No description provided for @animalStatusCancelled.
  ///
  /// In ar, this message translates to:
  /// **'ملغى'**
  String get animalStatusCancelled;

  /// No description provided for @animalStatusUnknown.
  ///
  /// In ar, this message translates to:
  /// **'قيد المتابعة'**
  String get animalStatusUnknown;

  /// No description provided for @animalsEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد مواشٍ بعد'**
  String get animalsEmptyTitle;

  /// No description provided for @animalsEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'بعد زيارة المزرعة واختيار ذبيحتك ستظهر هنا مع العربون والموعد.'**
  String get animalsEmptyBody;

  /// No description provided for @animalsBookVisitEmpty.
  ///
  /// In ar, this message translates to:
  /// **'احجز زيارة'**
  String get animalsBookVisitEmpty;

  /// No description provided for @animalsBookVisit.
  ///
  /// In ar, this message translates to:
  /// **'حجز زيارة'**
  String get animalsBookVisit;

  /// No description provided for @animalsLoadError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل مواشيك'**
  String get animalsLoadError;

  /// No description provided for @animalLoadError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل البيانات'**
  String get animalLoadError;

  /// No description provided for @animalCheckConnection.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من الاتصال ثم أعد المحاولة.'**
  String get animalCheckConnection;

  /// No description provided for @animalWeight.
  ///
  /// In ar, this message translates to:
  /// **'الوزن'**
  String get animalWeight;

  /// No description provided for @animalAgeLabel.
  ///
  /// In ar, this message translates to:
  /// **'العمر'**
  String get animalAgeLabel;

  /// No description provided for @animalPrice.
  ///
  /// In ar, this message translates to:
  /// **'السعر'**
  String get animalPrice;

  /// No description provided for @animalDeposit.
  ///
  /// In ar, this message translates to:
  /// **'العربون'**
  String get animalDeposit;

  /// No description provided for @animalDepositDue.
  ///
  /// In ar, this message translates to:
  /// **'{amount} · مستحق'**
  String animalDepositDue(String amount);

  /// No description provided for @animalDepositPaid.
  ///
  /// In ar, this message translates to:
  /// **'{amount} · مدفوع'**
  String animalDepositPaid(String amount);

  /// No description provided for @animalDepositPaidLine.
  ///
  /// In ar, this message translates to:
  /// **'العربون المدفوع'**
  String get animalDepositPaidLine;

  /// No description provided for @animalVisitCredit.
  ///
  /// In ar, this message translates to:
  /// **'رسوم الزيارة المخصومة'**
  String get animalVisitCredit;

  /// No description provided for @animalRemaining.
  ///
  /// In ar, this message translates to:
  /// **'المتبقي قبل التغليف والتوصيل'**
  String get animalRemaining;

  /// No description provided for @animalSlaughterDay.
  ///
  /// In ar, this message translates to:
  /// **'موعد الذبح'**
  String get animalSlaughterDay;

  /// No description provided for @animalPayFirstTitle.
  ///
  /// In ar, this message translates to:
  /// **'ادفع العربون لفتح المواعيد'**
  String get animalPayFirstTitle;

  /// No description provided for @animalPayFirstBody.
  ///
  /// In ar, this message translates to:
  /// **'يُحجز الحيوان لك حتى {time}.'**
  String animalPayFirstBody(String time);

  /// No description provided for @animalPendingTitle.
  ///
  /// In ar, this message translates to:
  /// **'جاري تأكيد الدفع'**
  String get animalPendingTitle;

  /// No description provided for @animalPendingBody.
  ///
  /// In ar, this message translates to:
  /// **'اسحب الشاشة لأسفل لتحديث الحالة.'**
  String get animalPendingBody;

  /// No description provided for @animalPickDayTitle.
  ///
  /// In ar, this message translates to:
  /// **'اختر يوم الذبح'**
  String get animalPickDayTitle;

  /// No description provided for @animalPickDayBody.
  ///
  /// In ar, this message translates to:
  /// **'بعدها تختار التقطيع والتغليف وتدفع المتبقي.'**
  String get animalPickDayBody;

  /// No description provided for @animalScheduledTitle.
  ///
  /// In ar, this message translates to:
  /// **'الذبح {day}'**
  String animalScheduledTitle(String day);

  /// No description provided for @animalOrderNumber.
  ///
  /// In ar, this message translates to:
  /// **'رقم الطلب {number}'**
  String animalOrderNumber(String number);

  /// No description provided for @animalUnpaidTitle.
  ///
  /// In ar, this message translates to:
  /// **'أكمل الدفع لتأكيد الموعد'**
  String get animalUnpaidTitle;

  /// No description provided for @animalUnpaidBody.
  ///
  /// In ar, this message translates to:
  /// **'يُلغى الموعد إن لم يكتمل الدفع حتى {time}.'**
  String animalUnpaidBody(String time);

  /// No description provided for @animalLinkedBody.
  ///
  /// In ar, this message translates to:
  /// **'ستجد العربون مخصومًا في طلب المناسبة.'**
  String get animalLinkedBody;

  /// No description provided for @animalPayDeposit.
  ///
  /// In ar, this message translates to:
  /// **'ادفع العربون {amount} ر.س'**
  String animalPayDeposit(String amount);

  /// No description provided for @occAnimalPrepaid.
  ///
  /// In ar, this message translates to:
  /// **'المدفوع مسبقًا للحيوان المرتبط'**
  String get occAnimalPrepaid;

  /// No description provided for @animalPayDepositShort.
  ///
  /// In ar, this message translates to:
  /// **'ادفع العربون'**
  String get animalPayDepositShort;

  /// No description provided for @animalConfirmDay.
  ///
  /// In ar, this message translates to:
  /// **'تأكيد موعد الذبح'**
  String get animalConfirmDay;

  /// No description provided for @animalDayConfirmed.
  ///
  /// In ar, this message translates to:
  /// **'تم تأكيد الموعد'**
  String get animalDayConfirmed;

  /// No description provided for @animalLinkOccasion.
  ///
  /// In ar, this message translates to:
  /// **'اربطه بطلب مناسبة'**
  String get animalLinkOccasion;

  /// No description provided for @animalLinkBody.
  ///
  /// In ar, this message translates to:
  /// **'اختر طلب المناسبة الذي يُذبح له الحيوان. لا يمكن فك الربط من التطبيق.'**
  String get animalLinkBody;

  /// No description provided for @animalLinkEmpty.
  ///
  /// In ar, this message translates to:
  /// **'لا يوجد طلب مناسبة ينتظر التسعير. أنشئ طلبًا أولًا ثم اربط الحيوان به.'**
  String get animalLinkEmpty;

  /// No description provided for @animalLinkConfirm.
  ///
  /// In ar, this message translates to:
  /// **'ربط الحيوان'**
  String get animalLinkConfirm;

  /// No description provided for @animalViewOccasion.
  ///
  /// In ar, this message translates to:
  /// **'عرض طلب المناسبة'**
  String get animalViewOccasion;

  /// No description provided for @animalCancel.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء حجز الحيوان'**
  String get animalCancel;

  /// No description provided for @animalCancelTitle.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء حجز الحيوان؟'**
  String get animalCancelTitle;

  /// No description provided for @animalCancelBody.
  ///
  /// In ar, this message translates to:
  /// **'سيُتاح الحيوان لغيرك.'**
  String get animalCancelBody;

  /// No description provided for @animalCancelPaidBody.
  ///
  /// In ar, this message translates to:
  /// **'العربون غير مسترد بعد الدفع، وسيُتاح الحيوان لغيرك.'**
  String get animalCancelPaidBody;

  /// No description provided for @animalCancelledExpired.
  ///
  /// In ar, this message translates to:
  /// **'انتهت مهلة دفع العربون'**
  String get animalCancelledExpired;

  /// No description provided for @animalCancelledCustomer.
  ///
  /// In ar, this message translates to:
  /// **'ألغيته أنت'**
  String get animalCancelledCustomer;

  /// No description provided for @animalCancelledVendor.
  ///
  /// In ar, this message translates to:
  /// **'ألغاه البائع'**
  String get animalCancelledVendor;

  /// No description provided for @animalRefundPending.
  ///
  /// In ar, this message translates to:
  /// **'جاري رد العربون إليك.'**
  String get animalRefundPending;

  /// No description provided for @animalRefunded.
  ///
  /// In ar, this message translates to:
  /// **'رُدّ العربون إليك.'**
  String get animalRefunded;

  /// No description provided for @animalErrStatus.
  ///
  /// In ar, this message translates to:
  /// **'تغيّرت حالة الحيوان. راجع آخر حالة ثم أعد المحاولة.'**
  String get animalErrStatus;

  /// No description provided for @animalErrNotLinkable.
  ///
  /// In ar, this message translates to:
  /// **'لا يمكن ربط الحيوان بهذا الطلب. اختر طلبًا آخر.'**
  String get animalErrNotLinkable;

  /// No description provided for @animalErrLinkCooked.
  ///
  /// In ar, this message translates to:
  /// **'ما ينفع تربط الحيوان بطلب طبخ.'**
  String get animalErrLinkCooked;

  /// No description provided for @menuVisits.
  ///
  /// In ar, this message translates to:
  /// **'زياراتي'**
  String get menuVisits;

  /// No description provided for @visitsServiceTitle.
  ///
  /// In ar, this message translates to:
  /// **'زيارات المزارع'**
  String get visitsServiceTitle;

  /// No description provided for @visitsServiceSubtitle.
  ///
  /// In ar, this message translates to:
  /// **'احجز زيارة واختر ذبيحتك بنفسك'**
  String get visitsServiceSubtitle;

  /// No description provided for @visitsVendorsTitle.
  ///
  /// In ar, this message translates to:
  /// **'زيارات المزارع'**
  String get visitsVendorsTitle;

  /// No description provided for @visitsVendorsEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد مزارع متاحة'**
  String get visitsVendorsEmptyTitle;

  /// No description provided for @visitsVendorsEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'لا تتوفر زيارات الآن، عد لاحقًا.'**
  String get visitsVendorsEmptyBody;

  /// No description provided for @visitsVendorsError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل المزارع'**
  String get visitsVendorsError;

  /// No description provided for @visitsVerified.
  ///
  /// In ar, this message translates to:
  /// **'مزرعة معتمدة'**
  String get visitsVerified;

  /// No description provided for @visitsRatingVerified.
  ///
  /// In ar, this message translates to:
  /// **'{rating} · مزرعة معتمدة'**
  String visitsRatingVerified(String rating);

  /// No description provided for @visitsFeeFree.
  ///
  /// In ar, this message translates to:
  /// **'زيارة مجانية'**
  String get visitsFeeFree;

  /// No description provided for @visitsFeeAmount.
  ///
  /// In ar, this message translates to:
  /// **'رسوم الزيارة {price}'**
  String visitsFeeAmount(String price);

  /// No description provided for @visitsBookTitle.
  ///
  /// In ar, this message translates to:
  /// **'حجز زيارة'**
  String get visitsBookTitle;

  /// No description provided for @visitsDay.
  ///
  /// In ar, this message translates to:
  /// **'يوم الزيارة'**
  String get visitsDay;

  /// No description provided for @visitsTime.
  ///
  /// In ar, this message translates to:
  /// **'وقت الزيارة'**
  String get visitsTime;

  /// No description provided for @visitsVisitors.
  ///
  /// In ar, this message translates to:
  /// **'عدد الزوار'**
  String get visitsVisitors;

  /// No description provided for @visitsVisitorsDecrease.
  ///
  /// In ar, this message translates to:
  /// **'زائر أقل'**
  String get visitsVisitorsDecrease;

  /// No description provided for @visitsVisitorsIncrease.
  ///
  /// In ar, this message translates to:
  /// **'زائر إضافي'**
  String get visitsVisitorsIncrease;

  /// No description provided for @visitsFeeCreditBody.
  ///
  /// In ar, this message translates to:
  /// **'تُخصم من ثمن أي ذبيحة تحجزها خلال الزيارة.'**
  String get visitsFeeCreditBody;

  /// No description provided for @visitsFeePaidOnBooking.
  ///
  /// In ar, this message translates to:
  /// **'تُدفع عند تأكيد الحجز.'**
  String get visitsFeePaidOnBooking;

  /// No description provided for @visitsFreeTitle.
  ///
  /// In ar, this message translates to:
  /// **'الزيارة مجانية'**
  String get visitsFreeTitle;

  /// No description provided for @visitsFreeBody.
  ///
  /// In ar, this message translates to:
  /// **'لا رسوم على هذه الزيارة.'**
  String get visitsFreeBody;

  /// No description provided for @visitsDayFullTitle.
  ///
  /// In ar, this message translates to:
  /// **'اكتملت مواعيد هذا اليوم'**
  String get visitsDayFullTitle;

  /// No description provided for @visitsDayClosedTitle.
  ///
  /// In ar, this message translates to:
  /// **'المزرعة مغلقة هذا اليوم'**
  String get visitsDayClosedTitle;

  /// No description provided for @visitsPickOtherDay.
  ///
  /// In ar, this message translates to:
  /// **'اختر يومًا آخر من التقويم أعلاه.'**
  String get visitsPickOtherDay;

  /// No description provided for @visitsConfirm.
  ///
  /// In ar, this message translates to:
  /// **'تأكيد الحجز'**
  String get visitsConfirm;

  /// No description provided for @visitsSlotsEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد مواعيد متاحة'**
  String get visitsSlotsEmptyTitle;

  /// No description provided for @visitsSlotsEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'لا تتوفر زيارات هذا الأسبوع، جرّب مزرعة أخرى.'**
  String get visitsSlotsEmptyBody;

  /// No description provided for @visitsBrowseFarms.
  ///
  /// In ar, this message translates to:
  /// **'تصفّح المزارع'**
  String get visitsBrowseFarms;

  /// No description provided for @visitsSlotsError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل المواعيد'**
  String get visitsSlotsError;

  /// No description provided for @visitsErrorBody.
  ///
  /// In ar, this message translates to:
  /// **'تحقق من الاتصال ثم أعد المحاولة.'**
  String get visitsErrorBody;

  /// No description provided for @visitsPayTitle.
  ///
  /// In ar, this message translates to:
  /// **'طريقة دفع الرسوم'**
  String get visitsPayTitle;

  /// No description provided for @visitsPay.
  ///
  /// In ar, this message translates to:
  /// **'ادفع {price}'**
  String visitsPay(String price);

  /// No description provided for @visitsErrSlotFull.
  ///
  /// In ar, this message translates to:
  /// **'الموعد اكتمل، اختر موعدًا آخر'**
  String get visitsErrSlotFull;

  /// No description provided for @visitsErrAlreadyBooked.
  ///
  /// In ar, this message translates to:
  /// **'عندك حجز في نفس الموعد'**
  String get visitsErrAlreadyBooked;

  /// No description provided for @visitsErrSlotUnavailable.
  ///
  /// In ar, this message translates to:
  /// **'هذا الموعد لم يعد متاحًا، اختر موعدًا آخر'**
  String get visitsErrSlotUnavailable;

  /// No description provided for @visitsErrVisitorsLimit.
  ///
  /// In ar, this message translates to:
  /// **'{max, plural, =1{الحد الأقصى زائر واحد للحجز} =2{الحد الأقصى زائران للحجز} few{الحد الأقصى {max} زوار للحجز} many{الحد الأقصى {max} زائرًا للحجز} other{الحد الأقصى {max} زائر للحجز}}'**
  String visitsErrVisitorsLimit(int max);

  /// No description provided for @visitsErrActionNotAllowed.
  ///
  /// In ar, this message translates to:
  /// **'لا يمكن تنفيذ هذا الإجراء على الحجز الآن'**
  String get visitsErrActionNotAllowed;

  /// No description provided for @visitsDetailTitle.
  ///
  /// In ar, this message translates to:
  /// **'تفاصيل الحجز'**
  String get visitsDetailTitle;

  /// No description provided for @visitsNumber.
  ///
  /// In ar, this message translates to:
  /// **'حجز رقم {number}'**
  String visitsNumber(String number);

  /// No description provided for @visitsStatusPendingPayment.
  ///
  /// In ar, this message translates to:
  /// **'بانتظار الدفع'**
  String get visitsStatusPendingPayment;

  /// No description provided for @visitsStatusBooked.
  ///
  /// In ar, this message translates to:
  /// **'مؤكد'**
  String get visitsStatusBooked;

  /// No description provided for @visitsStatusCheckedIn.
  ///
  /// In ar, this message translates to:
  /// **'تم الحضور'**
  String get visitsStatusCheckedIn;

  /// No description provided for @visitsStatusCompleted.
  ///
  /// In ar, this message translates to:
  /// **'تمت الزيارة'**
  String get visitsStatusCompleted;

  /// No description provided for @visitsStatusCancelled.
  ///
  /// In ar, this message translates to:
  /// **'ملغي'**
  String get visitsStatusCancelled;

  /// No description provided for @visitsStatusNoShow.
  ///
  /// In ar, this message translates to:
  /// **'لم يحضر'**
  String get visitsStatusNoShow;

  /// No description provided for @visitsStatusExpired.
  ///
  /// In ar, this message translates to:
  /// **'انتهت مهلة الدفع'**
  String get visitsStatusExpired;

  /// No description provided for @visitsStatusUnknown.
  ///
  /// In ar, this message translates to:
  /// **'غير معروف'**
  String get visitsStatusUnknown;

  /// No description provided for @visitsDayLabel.
  ///
  /// In ar, this message translates to:
  /// **'اليوم'**
  String get visitsDayLabel;

  /// No description provided for @visitsTimeLabel.
  ///
  /// In ar, this message translates to:
  /// **'الوقت'**
  String get visitsTimeLabel;

  /// No description provided for @visitsVisitorsLabel.
  ///
  /// In ar, this message translates to:
  /// **'الزوار'**
  String get visitsVisitorsLabel;

  /// No description provided for @visitsFeeLabel.
  ///
  /// In ar, this message translates to:
  /// **'رسوم الزيارة'**
  String get visitsFeeLabel;

  /// No description provided for @visitsFree.
  ///
  /// In ar, this message translates to:
  /// **'مجانية'**
  String get visitsFree;

  /// No description provided for @visitsTimeRiyadh.
  ///
  /// In ar, this message translates to:
  /// **'{time} بتوقيت الرياض'**
  String visitsTimeRiyadh(String time);

  /// No description provided for @visitsVisitorCount.
  ///
  /// In ar, this message translates to:
  /// **'{count, plural, =1{زائر واحد} =2{زائران} few{{count} زوار} many{{count} زائرًا} other{{count} زائر}}'**
  String visitsVisitorCount(int count);

  /// No description provided for @visitsInstructionsTitle.
  ///
  /// In ar, this message translates to:
  /// **'تعليمات الوصول'**
  String get visitsInstructionsTitle;

  /// No description provided for @visitsFreeCancelTitle.
  ///
  /// In ar, this message translates to:
  /// **'الإلغاء مجاني'**
  String get visitsFreeCancelTitle;

  /// No description provided for @visitsFreeCancelBody.
  ///
  /// In ar, this message translates to:
  /// **'يمكنك الإلغاء واسترداد الرسوم كاملة حتى {when}.'**
  String visitsFreeCancelBody(String when);

  /// No description provided for @visitsLateCancelTitle.
  ///
  /// In ar, this message translates to:
  /// **'الإلغاء بدون استرداد'**
  String get visitsLateCancelTitle;

  /// No description provided for @visitsLateCancelBody.
  ///
  /// In ar, this message translates to:
  /// **'بقي أقل من 24 ساعة على الزيارة، فالإلغاء الآن لا يستردّ الرسوم.'**
  String get visitsLateCancelBody;

  /// No description provided for @visitsCancelAnyTimeBody.
  ///
  /// In ar, this message translates to:
  /// **'يمكنك إلغاء الزيارة قبل موعدها.'**
  String get visitsCancelAnyTimeBody;

  /// No description provided for @visitsCancelledTitle.
  ///
  /// In ar, this message translates to:
  /// **'تم إلغاء الحجز'**
  String get visitsCancelledTitle;

  /// No description provided for @visitsCancelledByVendorTitle.
  ///
  /// In ar, this message translates to:
  /// **'ألغت المزرعة الحجز'**
  String get visitsCancelledByVendorTitle;

  /// No description provided for @visitsRefundedCard.
  ///
  /// In ar, this message translates to:
  /// **'أُعيد مبلغ {amount} إلى بطاقتك.'**
  String visitsRefundedCard(String amount);

  /// No description provided for @visitsRefundedWallet.
  ///
  /// In ar, this message translates to:
  /// **'أُعيد مبلغ {amount} إلى محفظتك.'**
  String visitsRefundedWallet(String amount);

  /// No description provided for @visitsRefundPending.
  ///
  /// In ar, this message translates to:
  /// **'سيُعاد مبلغ {amount} إلى بطاقتك خلال 3 أيام عمل.'**
  String visitsRefundPending(String amount);

  /// No description provided for @visitsNoRefund.
  ///
  /// In ar, this message translates to:
  /// **'لا يوجد استرداد لرسوم الزيارة.'**
  String get visitsNoRefund;

  /// No description provided for @visitsExpiredBody.
  ///
  /// In ar, this message translates to:
  /// **'لم يكتمل الدفع خلال 15 دقيقة فانتهت مهلة الحجز. احجز من جديد.'**
  String get visitsExpiredBody;

  /// No description provided for @visitsPendingTitle.
  ///
  /// In ar, this message translates to:
  /// **'أكمل الدفع لتأكيد الحجز'**
  String get visitsPendingTitle;

  /// No description provided for @visitsPendingBody.
  ///
  /// In ar, this message translates to:
  /// **'المقاعد محجوزة لك حتى {time}.'**
  String visitsPendingBody(String time);

  /// No description provided for @visitsNoShowTitle.
  ///
  /// In ar, this message translates to:
  /// **'لم يتم الحضور'**
  String get visitsNoShowTitle;

  /// No description provided for @visitsDoneTitle.
  ///
  /// In ar, this message translates to:
  /// **'تمت الزيارة'**
  String get visitsDoneTitle;

  /// No description provided for @visitsCreditBody.
  ///
  /// In ar, this message translates to:
  /// **'تُخصم {amount} من ثمن الذبيحة التي حجزتها.'**
  String visitsCreditBody(String amount);

  /// No description provided for @visitsOpenMaps.
  ///
  /// In ar, this message translates to:
  /// **'فتح الموقع في الخرائط'**
  String get visitsOpenMaps;

  /// No description provided for @visitsCall.
  ///
  /// In ar, this message translates to:
  /// **'اتصال بالمزرعة'**
  String get visitsCall;

  /// No description provided for @visitsCallFailed.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر فتح الاتصال.'**
  String get visitsCallFailed;

  /// No description provided for @visitsCancel.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء الحجز'**
  String get visitsCancel;

  /// No description provided for @visitsPayNow.
  ///
  /// In ar, this message translates to:
  /// **'إكمال الدفع {price}'**
  String visitsPayNow(String price);

  /// No description provided for @visitsBookAgain.
  ///
  /// In ar, this message translates to:
  /// **'احجز من جديد'**
  String get visitsBookAgain;

  /// No description provided for @visitsCancelSheetTitle.
  ///
  /// In ar, this message translates to:
  /// **'إلغاء الزيارة؟'**
  String get visitsCancelSheetTitle;

  /// No description provided for @visitsCancelRefundCard.
  ///
  /// In ar, this message translates to:
  /// **'بنرجّع لك رسوم الزيارة {amount} كاملة على بطاقتك.'**
  String visitsCancelRefundCard(String amount);

  /// No description provided for @visitsCancelRefundWallet.
  ///
  /// In ar, this message translates to:
  /// **'بنرجّع لك رسوم الزيارة {amount} كاملة في محفظتك.'**
  String visitsCancelRefundWallet(String amount);

  /// No description provided for @visitsCancelNoRefund.
  ///
  /// In ar, this message translates to:
  /// **'باقي أقل من 24 ساعة على الزيارة، فما بترجع لك رسوم الزيارة {amount}.'**
  String visitsCancelNoRefund(String amount);

  /// No description provided for @visitsCancelUnpaid.
  ///
  /// In ar, this message translates to:
  /// **'بنلغي الحجز وما بينخصم منك شي.'**
  String get visitsCancelUnpaid;

  /// No description provided for @visitsCancelFree.
  ///
  /// In ar, this message translates to:
  /// **'بنلغي حجزك والموعد بيصير متاح لغيرك.'**
  String get visitsCancelFree;

  /// No description provided for @visitsCancelConfirm.
  ///
  /// In ar, this message translates to:
  /// **'إيه، ألغِ'**
  String get visitsCancelConfirm;

  /// No description provided for @visitsCancelKeep.
  ///
  /// In ar, this message translates to:
  /// **'تراجع'**
  String get visitsCancelKeep;

  /// No description provided for @visitsDetailError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل الحجز'**
  String get visitsDetailError;

  /// No description provided for @visitsBooked.
  ///
  /// In ar, this message translates to:
  /// **'تم تأكيد زيارتك'**
  String get visitsBooked;

  /// No description provided for @visitsMineTitle.
  ///
  /// In ar, this message translates to:
  /// **'زياراتي'**
  String get visitsMineTitle;

  /// No description provided for @visitsUpcoming.
  ///
  /// In ar, this message translates to:
  /// **'القادمة'**
  String get visitsUpcoming;

  /// No description provided for @visitsPast.
  ///
  /// In ar, this message translates to:
  /// **'السابقة'**
  String get visitsPast;

  /// No description provided for @visitsUpcomingEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد زيارات قادمة'**
  String get visitsUpcomingEmptyTitle;

  /// No description provided for @visitsUpcomingEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'احجز زيارة لمزرعة واختر ذبيحتك بنفسك.'**
  String get visitsUpcomingEmptyBody;

  /// No description provided for @visitsBookVisit.
  ///
  /// In ar, this message translates to:
  /// **'احجز زيارة'**
  String get visitsBookVisit;

  /// No description provided for @visitsPastEmptyTitle.
  ///
  /// In ar, this message translates to:
  /// **'لا توجد زيارات سابقة'**
  String get visitsPastEmptyTitle;

  /// No description provided for @visitsPastEmptyBody.
  ///
  /// In ar, this message translates to:
  /// **'زياراتك المنتهية والملغاة ستظهر هنا.'**
  String get visitsPastEmptyBody;

  /// No description provided for @visitsMineError.
  ///
  /// In ar, this message translates to:
  /// **'تعذّر تحميل زياراتك'**
  String get visitsMineError;

  /// No description provided for @feedDiscardTitle.
  ///
  /// In ar, this message translates to:
  /// **'تجاهل التغييرات؟'**
  String get feedDiscardTitle;

  /// No description provided for @feedDiscardBody.
  ///
  /// In ar, this message translates to:
  /// **'لديك بيانات غير محفوظة. هل تريد المغادرة وتجاهلها؟'**
  String get feedDiscardBody;

  /// No description provided for @feedDiscardConfirm.
  ///
  /// In ar, this message translates to:
  /// **'تجاهل'**
  String get feedDiscardConfirm;
}

class _AppLocalizationsDelegate extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) => <String>['ar', 'en'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'ar':
      return AppLocalizationsAr();
    case 'en':
      return AppLocalizationsEn();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
