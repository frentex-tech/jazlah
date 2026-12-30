import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/complaints/presentation/complaints_providers.dart';
import 'package:jazlah/features/feed/data/feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/seller/my_listings_screen.dart';
import 'package:jazlah/features/feed/presentation/seller/post_listing_screen.dart';
import 'package:jazlah/features/feed/presentation/seller/seller_apply_screen.dart';

import '../../helpers/pump_screen.dart';

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

/// The mock with a few answers swapped: a fixed `me`, a failing create, a failing `me`.
class FakeFeed extends MockFeedRepository {
  FakeFeed({super.sellerStatus, this.meValue, this.createError, this.meError})
    : super(delay: Duration.zero, now: () => DateTime.utc(2026, 12, 25, 9));

  FeedMe? meValue;
  ApiError? createError;
  ApiError? meError;
  final List<FeedListingDraft> created = [];
  final List<FeedApplicationDraft> applied = [];

  @override
  Future<FeedMe> me() async {
    if (meError case final e?) throw e;
    return meValue ?? super.me();
  }

  @override
  Future<MyFeedListing> createListing(FeedListingDraft draft, {required String idempotencyKey}) async {
    created.add(draft);
    if (createError case final e?) throw e;
    return super.createListing(draft, idempotencyKey: idempotencyKey);
  }

  @override
  Future<FeedSellerApplication> apply(FeedApplicationDraft draft) {
    applied.add(draft);
    return super.apply(draft);
  }
}

/// Banned before ever selling: «لا يمكنك التسجيل كبائع» (P4M-2 keeps it for him only).
const FeedMe bannedNeverSold = FeedMe(
  sellerStatus: FeedSellerStatus.banned,
  feedBanned: true,
  listingCounts: FeedListingCounts(),
  maxActiveListings: 20,
);

FeedSellerApplication rejectedApplication() => FeedSellerApplication(
  id: 'app-1',
  businessName: 'مؤسسة الواحة للأعلاف',
  crNumber: '1010123456',
  city: 'الخرج',
  types: [MockFeedRepository.seededTypes.first],
  status: FeedApplicationStatus.rejected,
  rejectionReasonCode: FeedRejectionReason.invalidRegistration,
  rejectionNote: 'رقم السجل لا يطابق اسم النشاط',
  createdAt: DateTime.utc(2026, 12, 25, 8),
);

const Map<String, Object> _here = {'lat': 24.1556, 'lng': 47.3346, 'line': 'حي الخالدية', 'covered': true};

Future<void> pumpSeller(
  WidgetTester t,
  Widget screen,
  FeedRepository repo, {
  bool signedIn = true,
  String locale = 'ar',
  List<String> photos = const ['/tmp/a.jpg', '/tmp/b.jpg'],
}) async {
  await t.pumpScreen(
    screen,
    flags: const {Feature.feed, Feature.chat},
    prefs: {'locale': locale, 'onboardingSeen': true, 'location.selected': jsonEncode(_here)},
    // «إعلاناتي» with a Scaffold, so the success toast shows over it.
    routes: [
      GoRoute(
        path: Routes.myFeedListings,
        builder: (_, _) => const Scaffold(body: Text('mine')),
      ),
    ],
    overrides: [
      if (signedIn) sessionProvider.overrideWith(_SignedIn.new),
      feedRepositoryProvider.overrideWithValue(repo),
      photoPickerProvider.overrideWithValue(({required camera, required max}) async => photos.take(max).toList()),
    ],
  );
  await t.pumpAndSettle();
}

Finder field(String label) =>
    find.descendant(of: find.widgetWithText(JTextField, label), matching: find.byType(EditableText));

Future<void> tapIn(WidgetTester t, Finder f) async {
  await t.ensureVisible(f);
  await t.pumpAndSettle();
  await t.tap(f);
  await t.pumpAndSettle();
}

Future<void> type(WidgetTester t, String label, String text) async {
  await t.ensureVisible(field(label));
  await t.enterText(field(label), text);
  await t.pump();
}

/// The form's PopScope while busy: system back and swipe can't close it.
final Finder blockedBack = find.byWidgetPredicate((w) => w is PopScope && !w.canPop);

/// Lets a toast run out, so no timer is left.
Future<void> drain(WidgetTester t) async {
  await t.pump(const Duration(seconds: 5));
  await t.pumpAndSettle();
}

Future<void> smallScreen(WidgetTester t) async {
  t.view.physicalSize = const Size(320, 568);
  t.platformDispatcher.textScaleFactorTestValue = 1.3;
  addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
  await t.pumpAndSettle();
}

Future<void> fillPost(WidgetTester t) async {
  await tapIn(t, find.text('أضف صورة'));
  await tapIn(t, find.text('اختيار من الصور'));
  await tapIn(t, find.widgetWithText(JChip, 'برسيم'));
  await type(t, 'عنوان الإعلان', 'برسيم حجازي درجة أولى');
  await type(t, 'الكمية المتاحة', '120');
  await tapIn(t, find.widgetWithText(JChip, 'بالة'));
  await type(t, 'وزن الوحدة بالكجم (اختياري)', '20');
  await type(t, 'السعر لكل وحدة (ر.س)', '38.5');
  await tapIn(t, find.widgetWithText(JChip, 'الخرج'));
}

void main() {
  test('riyals to halalas', () {
    expect(feedParseHalalas('38'), 3800);
    expect(feedParseHalalas('38.5'), 3850);
    expect(feedParseHalalas('٣٨٫٠٥'), 3805);
    expect(feedParseHalalas(' 0.01 '), 1);
    expect(feedParseHalalas('38.555'), isNull);
    expect(feedParseHalalas('1,000'), isNull);
    expect(feedParseHalalas(''), isNull);
  });

  group('post listing', () {
    testWidgets('not a seller: the denied panel sends to the application', (t) async {
      await pumpSeller(t, const PostListingScreen(), FakeFeed(sellerStatus: FeedSellerStatus.none));
      expect(find.text('حسابك غير معتمد كبائع'), findsOneWidget);
      expect(find.text('نشر الإعلان'), findsNothing);
      await t.tap(find.text('قدّم طلب التسجيل'));
      await t.pumpAndSettle();
      expect(find.text('route:/feed/seller-apply'), findsOneWidget);
    });

    testWidgets('banned, never a seller: the banned panel', (t) async {
      await pumpSeller(t, const PostListingScreen(), FakeFeed(meValue: bannedNeverSold));
      expect(find.text('لا يمكنك التسجيل كبائع'), findsOneWidget);
      expect(find.text('تواصل مع الدعم'), findsOneWidget);
    });

    testWidgets('an empty submit shows the errors and disables the button; the chosen location counts', (t) async {
      final repo = FakeFeed();
      await pumpSeller(t, const PostListingScreen(), repo);
      await tapIn(t, find.text('نشر الإعلان'));
      expect(find.text('الكمية مطلوبة'), findsOneWidget);
      expect(find.text('السعر مطلوب'), findsOneWidget);
      expect(find.text('أضف صورة واحدة على الأقل'), findsOneWidget);
      expect(find.text('اختر المدينة'), findsOneWidget);
      // The location defaults to the user's chosen one.
      expect(find.text('حدّد موقع العلف على الخريطة'), findsNothing);
      expect(find.text('حي الخالدية'), findsOneWidget);
      expect(t.widget<JButton>(find.widgetWithText(JButton, 'نشر الإعلان')).onPressed, isNull);
      expect(repo.created, isEmpty);
    });

    testWidgets('a full form posts in halalas, toasts and goes to «إعلاناتي»', (t) async {
      final repo = FakeFeed();
      await pumpSeller(t, const PostListingScreen(), repo);
      await fillPost(t);
      await tapIn(t, find.text('نشر الإعلان'));
      final d = repo.created.single;
      expect(d.priceHalalasPerUnit, 3850);
      expect(d.quantity, 120);
      expect(d.unit, FeedUnit.bale);
      expect(d.unitWeightKg, 20);
      expect(d.city, 'الخرج');
      expect(d.imageMediaIds, hasLength(2));
      expect(d.location.latitude, 24.1556);
      expect(find.text('mine'), findsOneWidget);
      expect(find.text('تم نشر إعلانك'), findsOneWidget);
      expect((await repo.me()).listingCounts.active, 2);
      await drain(t);
    });

    testWidgets('FEED_LISTING_LIMIT says the max and stays on the form', (t) async {
      final repo = FakeFeed(
        createError: const ApiError(code: 'FEED_LISTING_LIMIT', details: {'max': 20}),
      );
      await pumpSeller(t, const PostListingScreen(), repo);
      await fillPost(t);
      await tapIn(t, find.text('نشر الإعلان'));
      expect(find.text('وصلت للحد الأقصى من الإعلانات (20)'), findsOneWidget);
      expect(find.text('نشر الإعلان'), findsOneWidget);
      await drain(t);
    });

    testWidgets('edit: prefilled from the listing, saves the change', (t) async {
      final repo = FakeFeed();
      const id = '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21';
      await pumpSeller(t, const PostListingScreen(editId: id), repo);
      expect(find.text('تعديل الإعلان'), findsOneWidget);
      expect(find.text('برسيم حجازي درجة أولى'), findsOneWidget);
      expect(find.text('38.00'), findsOneWidget);
      await type(t, 'عنوان الإعلان', 'برسيم حجازي ممتاز');
      await tapIn(t, find.text('حفظ التعديلات'));
      expect((await repo.myListing(id)).listing.title, 'برسيم حجازي ممتاز');
      expect(find.text('تم حفظ التعديلات'), findsOneWidget);
      await drain(t);
    });

    testWidgets('edit at 1,850.00 SAR: the price is prefilled with no comma and saves', (t) async {
      final repo = FakeFeed();
      const id = '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21';
      await repo.updateListing(id, await draftOf(repo, id, price: 185000));
      await pumpSeller(t, const PostListingScreen(editId: id), repo);
      expect(find.text('1850.00'), findsOneWidget);
      await type(t, 'عنوان الإعلان', 'برسيم حجازي ممتاز');
      await tapIn(t, find.text('حفظ التعديلات'));
      final l = (await repo.myListing(id)).listing;
      expect(l.title, 'برسيم حجازي ممتاز');
      expect(l.priceHalalasPerUnit, 185000);
      await drain(t);
    });

    testWidgets('edit: a city outside the list opens on «مدينة أخرى» with the name', (t) async {
      final repo = FakeFeed();
      const id = '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21';
      await repo.updateListing(id, await draftOf(repo, id, city: 'المجمعة'));
      await pumpSeller(t, const PostListingScreen(editId: id), repo);
      expect(t.widget<JChip>(find.widgetWithText(JChip, 'مدينة أخرى')).selected, isTrue);
      expect(find.widgetWithText(JTextField, 'اسم المدينة'), findsOneWidget);
      expect(find.text('المجمعة'), findsWidgets);
      await tapIn(t, find.text('حفظ التعديلات'));
      expect((await repo.myListing(id)).listing.city, 'المجمعة');
      await drain(t);
    });

    testWidgets('post: «مدينة أخرى» takes free text, 2–50 characters after trim', (t) async {
      final repo = FakeFeed();
      await pumpSeller(t, const PostListingScreen(), repo);
      await fillPost(t);
      await tapIn(t, find.widgetWithText(JChip, 'مدينة أخرى'));
      await type(t, 'اسم المدينة', ' م ');
      await tapIn(t, find.text('نشر الإعلان'));
      expect(find.text('أدخل اسم مدينة من 2 إلى 50 حرفًا'), findsOneWidget);
      expect(repo.created, isEmpty);
      await type(t, 'اسم المدينة', ' المجمعة ');
      await tapIn(t, find.text('نشر الإعلان'));
      expect(repo.created.single.city, 'المجمعة');
      await drain(t);
    });

    testWidgets('edit a removed listing: the removed state with a back action, no form', (t) async {
      await pumpSeller(t, const PostListingScreen(editId: 'l-removed-mine'), FakeFeed());
      expect(find.text('الإعلان لم يعد متاحًا'), findsOneWidget);
      // P4M-12: an admin removal, never «حذفه البائع».
      expect(find.text('أزالته الإدارة لمخالفته شروط سوق الأعلاف.'), findsOneWidget);
      expect(find.textContaining('حذفه البائع'), findsNothing);
      expect(find.text('حفظ التعديلات'), findsNothing);
      expect(find.byType(JTextField), findsNothing);
      await tapIn(t, find.widgetWithText(JButton, 'رجوع'));
      expect(find.text('الإعلان لم يعد متاحًا'), findsNothing);
    });

    testWidgets('posting: back is blocked, and the re-read runs even if the screen is gone', (t) async {
      final gate = Completer<void>();
      final repo = _SlowCreate(gate.future);
      await pumpSeller(t, const PostListingScreen(), repo);
      await fillPost(t);
      await t.tap(find.text('نشر الإعلان'));
      await t.pump();
      expect(blockedBack, findsOneWidget);
      final container = ProviderScope.containerOf(t.element(find.byType(PostListingScreen)));
      final before = await container.read(feedMeProvider.future);
      expect(before!.listingCounts.active, 1);
      // The screen goes away mid-post (e.g. a redirect).
      final keepAlive = container.listen(feedMeProvider, (_, _) {});
      GoRouter.of(t.element(find.byType(PostListingScreen))).go(Routes.myFeedListings);
      await t.pumpAndSettle();
      expect(find.byType(PostListingScreen), findsNothing);
      gate.complete();
      await t.pumpAndSettle();
      expect((await container.read(feedMeProvider.future))!.listingCounts.active, 2);
      keepAlive.close();
    });

    testWidgets('320×568 at 1.3: no overflow, filled and with errors', (t) async {
      await pumpSeller(t, const PostListingScreen(), FakeFeed());
      await smallScreen(t);
      await tapIn(t, find.text('نشر الإعلان'));
      expect(t.takeException(), isNull);
    });
  });

  group('seller application', () {
    testWidgets('the CR number is optional; its error shows only when typed', (t) async {
      final repo = FakeFeed(sellerStatus: FeedSellerStatus.none);
      await pumpSeller(t, const SellerApplyScreen(), repo);
      await tapIn(t, find.text('إرسال الطلب'));
      expect(find.text('اسم النشاط مطلوب'), findsOneWidget);
      expect(find.text('أدخل رقم سجل صحيح من 10 أرقام'), findsNothing);
      expect(find.text('اختر نوعًا واحدًا على الأقل'), findsOneWidget);
      await type(t, 'رقم السجل التجاري (اختياري)', '123');
      expect(find.text('أدخل رقم سجل صحيح من 10 أرقام'), findsOneWidget);
      expect(repo.applied, isEmpty);
    });

    testWidgets('a sent application shows «قيد المراجعة»', (t) async {
      final repo = FakeFeed(sellerStatus: FeedSellerStatus.none);
      await pumpSeller(t, const SellerApplyScreen(), repo);
      await type(t, 'اسم النشاط', 'مؤسسة وادي الخير للأعلاف');
      await tapIn(t, find.widgetWithText(JChip, 'الخرج'));
      await tapIn(t, find.widgetWithText(JChip, 'برسيم'));
      await tapIn(t, find.widgetWithText(JChip, 'تبن'));
      await tapIn(t, find.text('ارفع صورة السجل'));
      await tapIn(t, find.text('اختيار من الصور'));
      expect(find.textContaining('a.jpg'), findsOneWidget);
      await tapIn(t, find.text('إرسال الطلب'));
      final d = repo.applied.single;
      expect(d.crNumber, isNull);
      expect(d.typeIds, hasLength(2));
      expect(d.documentMediaId, isNotNull);
      expect(find.text('طلبك قيد المراجعة'), findsOneWidget);
    });

    testWidgets('rejected (131-51941): reason, note and next step; «تعديل الطلب» opens the form filled', (t) async {
      final repo = FakeFeed(
        sellerStatus: FeedSellerStatus.rejected,
        meValue: FeedMe(
          sellerStatus: FeedSellerStatus.rejected,
          application: rejectedApplication(),
          listingCounts: const FeedListingCounts(),
          maxActiveListings: 20,
        ),
      );
      await pumpSeller(t, const SellerApplyScreen(), repo);
      expect(find.text('لم نتمكن من اعتماد طلبك'), findsOneWidget);
      expect(
        find.text('سبب الرفض: السجل التجاري غير صحيح\nرقم السجل لا يطابق اسم النشاط\nأعد رفع صورة أوضح ثم أرسل الطلب.'),
        findsOneWidget,
      );
      expect(find.text('قدّم مرة أخرى'), findsNothing);
      await tapIn(t, find.text('تعديل الطلب'));
      expect(find.text('مؤسسة الواحة للأعلاف'), findsOneWidget);
      expect(find.text('1010123456'), findsOneWidget);
      expect(t.widget<JChip>(find.widgetWithText(JChip, 'الخرج')).selected, isTrue);
      // The old photo is only a media id in `/feed/me`: the tile asks for a new one.
      expect(find.text('ارفع صورة السجل'), findsOneWidget);
      await tapIn(t, find.text('إرسال الطلب'));
      final d = repo.applied.single;
      expect((d.businessName, d.crNumber, d.city), ('مؤسسة الواحة للأعلاف', '1010123456', 'الخرج'));
      expect(d.typeIds, [MockFeedRepository.seededTypes.first.id]);
      expect(d.documentMediaId, isNull);
    });

    testWidgets('rejected with a city outside the list: «مدينة أخرى» with the name, sent as typed', (t) async {
      final a = rejectedApplication();
      final repo = FakeFeed(
        sellerStatus: FeedSellerStatus.rejected,
        meValue: FeedMe(
          sellerStatus: FeedSellerStatus.rejected,
          application: FeedSellerApplication(
            id: a.id,
            businessName: a.businessName,
            crNumber: a.crNumber,
            city: 'المجمعة',
            types: a.types,
            status: a.status,
            createdAt: a.createdAt,
          ),
          listingCounts: const FeedListingCounts(),
          maxActiveListings: 20,
        ),
      );
      await pumpSeller(t, const SellerApplyScreen(), repo);
      await tapIn(t, find.text('تعديل الطلب'));
      expect(t.widget<JChip>(find.widgetWithText(JChip, 'مدينة أخرى')).selected, isTrue);
      expect(find.text('المجمعة'), findsOneWidget);
      await tapIn(t, find.text('إرسال الطلب'));
      expect(repo.applied.single.city, 'المجمعة');
    });

    testWidgets('sending: back is blocked', (t) async {
      final gate = Completer<void>();
      final repo = _SlowCreate(gate.future, sellerStatus: FeedSellerStatus.none);
      await pumpSeller(t, const SellerApplyScreen(), repo);
      await type(t, 'اسم النشاط', 'مؤسسة وادي الخير للأعلاف');
      await tapIn(t, find.widgetWithText(JChip, 'مدينة أخرى'));
      await type(t, 'اسم المدينة', 'المجمعة');
      await tapIn(t, find.widgetWithText(JChip, 'برسيم'));
      await t.tap(find.text('إرسال الطلب'));
      await t.pump();
      expect(blockedBack, findsOneWidget);
      gate.complete();
      await t.pumpAndSettle();
      expect(repo.applied.single.city, 'المجمعة');
      expect(find.text('طلبك قيد المراجعة'), findsOneWidget);
    });

    testWidgets('banned, never a seller: the banned panel', (t) async {
      await pumpSeller(t, const SellerApplyScreen(), FakeFeed(meValue: bannedNeverSold));
      expect(find.text('لا يمكنك التسجيل كبائع'), findsOneWidget);
    });

    testWidgets('approved: straight to «إعلاناتي»', (t) async {
      await pumpSeller(t, const SellerApplyScreen(), FakeFeed());
      expect(find.text('mine'), findsOneWidget);
    });

    testWidgets('320×568 at 1.3: no overflow', (t) async {
      await pumpSeller(t, const SellerApplyScreen(), FakeFeed(sellerStatus: FeedSellerStatus.none));
      await smallScreen(t);
      await tapIn(t, find.text('إرسال الطلب'));
      expect(t.takeException(), isNull);
    });
  });

  group('my listings', () {
    testWidgets('tabs with counts; pause moves the listing and re-reads', (t) async {
      await pumpSeller(t, const MyListingsScreen(), FakeFeed());
      expect(find.text('منشورة (1)'), findsOneWidget);
      expect(find.text('متوقفة (1)'), findsOneWidget);
      expect(find.text('برسيم حجازي درجة أولى'), findsOneWidget);
      expect(find.text('منشور'), findsOneWidget);
      expect(find.text('إعلان جديد'), findsOneWidget);
      // allowedActions of an active listing.
      for (final a in ['تعديل', 'إيقاف', 'تجديد', 'حذف']) {
        expect(find.widgetWithText(JButton, a), findsOneWidget);
      }
      await tapIn(t, find.widgetWithText(JButton, 'إيقاف'));
      expect(find.text('تم إيقاف الإعلان'), findsOneWidget);
      expect(find.text('منشورة (0)'), findsOneWidget);
      expect(find.text('متوقفة (2)'), findsOneWidget);
      expect(find.text('لا توجد إعلانات هنا'), findsOneWidget);
      await drain(t);
    });

    testWidgets('removed tab: the reason notice and no buttons', (t) async {
      await pumpSeller(t, const MyListingsScreen(), FakeFeed());
      await tapIn(t, find.text('محذوفة (1)'));
      expect(find.text('سبب الحذف: سعر أو وصف مضلل\nالسعر لا يطابق الوصف'), findsOneWidget);
      expect(find.byType(JNotice), findsOneWidget);
      expect(find.widgetWithText(JButton, 'تعديل'), findsNothing);
    });

    testWidgets('delete asks first', (t) async {
      final repo = FakeFeed();
      await pumpSeller(t, const MyListingsScreen(), repo);
      await tapIn(t, find.widgetWithText(JButton, 'حذف'));
      expect(find.text('حذف الإعلان؟'), findsOneWidget);
      await tapIn(t, find.descendant(of: find.byType(JDialog), matching: find.text('إلغاء')));
      expect((await repo.me()).listingCounts.active, 1);
      await tapIn(t, find.widgetWithText(JButton, 'حذف'));
      await tapIn(t, find.descendant(of: find.byType(JDialog), matching: find.text('حذف')));
      expect(find.text('تم حذف الإعلان'), findsOneWidget);
      expect((await repo.me()).listingCounts.active, 0);
      await drain(t);
    });

    testWidgets('empty: «لم تنشر أي إعلان بعد» with «نشر إعلان»', (t) async {
      final repo = FakeFeed(
        meValue: const FeedMe(
          sellerStatus: FeedSellerStatus.approved,
          listingCounts: FeedListingCounts(),
          maxActiveListings: 20,
        ),
      );
      await pumpSeller(t, const MyListingsScreen(), repo);
      expect(find.text('لم تنشر أي إعلان بعد'), findsOneWidget);
      expect(find.byType(JTabs), findsNothing);
      await t.tap(find.text('نشر إعلان'));
      await t.pumpAndSettle();
      expect(find.text('route:/feed/post'), findsOneWidget);
    });

    testWidgets('error: retry', (t) async {
      final repo = FakeFeed(meError: const ApiError(code: 'INTERNAL'));
      await pumpSeller(t, const MyListingsScreen(), repo);
      expect(find.text('تعذّر تحميل إعلاناتك'), findsOneWidget);
      repo.meError = null;
      await t.tap(find.text('إعادة المحاولة'));
      await t.pumpAndSettle();
      expect(find.text('منشورة (1)'), findsOneWidget);
    });

    testWidgets('loading: the skeleton', (t) async {
      final never = Completer<FeedMe>();
      final repo = _SlowMe(never.future);
      await t.pumpScreen(
        const MyListingsScreen(),
        overrides: [sessionProvider.overrideWith(_SignedIn.new), feedRepositoryProvider.overrideWithValue(repo)],
      );
      await t.pump();
      expect(find.byType(JSkeletonRow), findsNWidgets(3));
    });

    testWidgets('not a seller: denied with the apply button', (t) async {
      await pumpSeller(t, const MyListingsScreen(), FakeFeed(sellerStatus: FeedSellerStatus.none));
      expect(find.text('حسابك غير معتمد كبائع'), findsOneWidget);
      await t.tap(find.text('قدّم طلب التسجيل'));
      await t.pumpAndSettle();
      expect(find.text('route:/feed/seller-apply'), findsOneWidget);
    });

    // P4M-8: Figma 131-51921 on «إعلاناتي» and the post screen, not «حسابك غير معتمد كبائع».
    for (final (name, screen) in [('my listings', const MyListingsScreen()), ('post', const PostListingScreen())]) {
      testWidgets('P4M-8 $name: a pending applicant sees «طلبك قيد المراجعة»', (t) async {
        await pumpSeller(t, screen, FakeFeed(sellerStatus: FeedSellerStatus.pending));
        expect(find.text('طلبك قيد المراجعة'), findsOneWidget);
        expect(find.text('حسابك غير معتمد كبائع'), findsNothing);
      });
    }

    testWidgets('P4M-8: a rejected applicant sees the reason and «تعديل الطلب» opens the application', (t) async {
      final repo = FakeFeed(
        meValue: FeedMe(
          sellerStatus: FeedSellerStatus.rejected,
          application: rejectedApplication(),
          listingCounts: const FeedListingCounts(),
          maxActiveListings: 20,
        ),
      );
      await pumpSeller(t, const MyListingsScreen(), repo);
      expect(find.text('لم نتمكن من اعتماد طلبك'), findsOneWidget);
      expect(find.textContaining('رقم السجل لا يطابق اسم النشاط'), findsOneWidget);
      await t.tap(find.text('تعديل الطلب'));
      await t.pumpAndSettle();
      // `edit=1`: the application screen opens straight on the filled form.
      expect(find.text('route:/feed/seller-apply'), findsOneWidget);
      expect(GoRouter.of(t.element(find.text('route:/feed/seller-apply'))).state.uri.queryParameters['edit'], '1');
    });

    testWidgets('SellerApplyScreen(edit: true) on a rejected application opens the filled form at once', (t) async {
      final repo = FakeFeed(
        sellerStatus: FeedSellerStatus.rejected,
        meValue: FeedMe(
          sellerStatus: FeedSellerStatus.rejected,
          application: rejectedApplication(),
          listingCounts: const FeedListingCounts(),
          maxActiveListings: 20,
        ),
      );
      await pumpSeller(t, const SellerApplyScreen(edit: true), repo);
      expect(find.text('لم نتمكن من اعتماد طلبك'), findsNothing);
      expect(find.text('مؤسسة الواحة للأعلاف'), findsOneWidget);
      expect(find.text('إرسال الطلب'), findsOneWidget);
    });

    // P4M-2: read-only for a banned seller (feed.md K-11: pause and delete only).
    testWidgets('P4M-2: a banned seller reads his listings, the notice on top, take-down buttons only', (t) async {
      await pumpSeller(t, const MyListingsScreen(), FakeFeed(sellerStatus: FeedSellerStatus.banned));
      expect(
        find.text('حسابك موقوف في سوق الأعلاف. يمكنك الاطلاع على إعلاناتك وأسباب الحذف، وإيقافها أو حذفها فقط.'),
        findsOneWidget,
      );
      expect(find.text('لا يمكنك التسجيل كبائع'), findsNothing);
      expect(find.text('منشورة (1)'), findsOneWidget);
      expect(find.text('برسيم حجازي درجة أولى'), findsOneWidget);
      expect(find.text('إعلان جديد'), findsNothing);
      for (final a in ['تعديل', 'تجديد']) {
        expect(find.widgetWithText(JButton, a), findsNothing);
      }
      expect(find.widgetWithText(JButton, 'حذف'), findsOneWidget);
      await tapIn(t, find.widgetWithText(JButton, 'إيقاف'));
      expect(find.text('تم إيقاف الإعلان'), findsOneWidget);
      expect(find.text('متوقفة (2)'), findsOneWidget);
      await drain(t);
      await tapIn(t, find.text('متوقفة (2)'));
      // Paused: no «استئناف» (resume is refused while banned).
      expect(find.widgetWithText(JButton, 'استئناف'), findsNothing);
      await tapIn(t, find.text('محذوفة (1)'));
      expect(find.text('سبب الحذف: سعر أو وصف مضلل\nالسعر لا يطابق الوصف'), findsOneWidget);
    });

    testWidgets('P4M-2: a banned user who never sold keeps «لا يمكنك التسجيل كبائع»', (t) async {
      await pumpSeller(t, const MyListingsScreen(), FakeFeed(meValue: bannedNeverSold));
      expect(find.text('لا يمكنك التسجيل كبائع'), findsOneWidget);
    });

    testWidgets('P4M-2: post screen for a banned ex-seller: suspended, not «لا يمكنك التسجيل كبائع»', (t) async {
      await pumpSeller(t, const PostListingScreen(), FakeFeed(sellerStatus: FeedSellerStatus.banned));
      expect(find.text('حسابك موقوف في سوق الأعلاف'), findsOneWidget);
      expect(find.text('لا يمكنك التسجيل كبائع'), findsNothing);
    });

    // `?listing=<id>` from a listing notification (P4M-2).
    testWidgets('focus: a removed listing opens the removed tab with its reason, banned too', (t) async {
      await pumpSeller(
        t,
        const MyListingsScreen(focusListingId: 'l-removed-mine'),
        FakeFeed(sellerStatus: FeedSellerStatus.banned),
      );
      expect(find.text('سبب الحذف: سعر أو وصف مضلل\nالسعر لا يطابق الوصف'), findsOneWidget);
    });

    testWidgets('focus: a failed read stays on the first tab', (t) async {
      await pumpSeller(t, const MyListingsScreen(focusListingId: 'nope'), FakeFeed());
      expect(find.text('برسيم حجازي درجة أولى'), findsOneWidget);
    });

    // P4M-3: Figma's stats plus the end date (Riyadh); «تجديد» moves it.
    testWidgets('P4M-3: a live card shows its end date; renew shows the toast and the new date', (t) async {
      await pumpSeller(t, const MyListingsScreen(), FakeFeed());
      expect(find.textContaining('ينتهي 23 يناير'), findsOneWidget);
      await tapIn(t, find.widgetWithText(JButton, 'تجديد'));
      expect(find.text('تم تجديد الإعلان'), findsOneWidget);
      expect(find.textContaining('ينتهي 24 يناير'), findsOneWidget);
      await drain(t);
    });

    testWidgets('guest: sign in', (t) async {
      await pumpSeller(t, const MyListingsScreen(), FakeFeed(), signedIn: false);
      expect(find.text('سجّل دخولك للمتابعة'), findsOneWidget);
    });

    testWidgets('320×568 at 1.3: no overflow', (t) async {
      await pumpSeller(t, const MyListingsScreen(), FakeFeed());
      await smallScreen(t);
      expect(t.takeException(), isNull);
      await tapIn(t, find.text('محذوفة (1)'));
      expect(t.takeException(), isNull);
    });
  });

  group('my listing card', () {
    testWidgets('a tab switch mid-action still re-reads the counts', (t) async {
      final repo = _GatedPause();
      await pumpSeller(t, const MyListingsScreen(), repo);
      await t.tap(find.widgetWithText(JButton, 'إيقاف'));
      await t.pump();
      // The card goes away while «إيقاف» is in flight.
      await t.tap(find.text('متوقفة (1)'));
      await t.pump();
      repo.gate.complete();
      await t.pumpAndSettle();
      expect(find.text('منشورة (0)'), findsOneWidget);
      expect(find.text('متوقفة (2)'), findsOneWidget);
      await drain(t);
    });
  });

  group('design QA', () {
    testWidgets("F-12: the price hint is Figma's without the tax words", (t) async {
      await pumpSeller(t, const PostListingScreen(), FakeFeed());
      expect(find.text('السعر بالريال السعودي'), findsOneWidget);
      expect(find.textContaining('ضريبة'), findsNothing);
    });

    // Figma 131-51364 (post) and 131-51841 (apply) pack chips and the switch at the end edge, like the request form.
    testWidgets('F-14: post chips and the delivery switch sit at the end edge', (t) async {
      await pumpSeller(t, const PostListingScreen(), FakeFeed());
      final wraps = t.widgetList<Wrap>(find.byType(Wrap));
      expect(wraps, hasLength(3));
      expect(wraps.map((w) => w.alignment), everyElement(WrapAlignment.end));
      final align = t.widget<Align>(find.ancestor(of: find.byType(JSwitch), matching: find.byType(Align)).first);
      expect(align.alignment, AlignmentDirectional.centerEnd);
    });

    testWidgets('F-14: apply chips sit at the end edge', (t) async {
      await pumpSeller(t, const SellerApplyScreen(), FakeFeed(sellerStatus: FeedSellerStatus.none));
      final wraps = t.widgetList<Wrap>(find.byType(Wrap));
      expect(wraps, hasLength(2));
      expect(wraps.map((w) => w.alignment), everyElement(WrapAlignment.end));
    });
  });
}

class _SlowMe extends FakeFeed {
  _SlowMe(this.future);

  final Future<FeedMe> future;

  @override
  Future<FeedMe> me() => future;
}

/// «إيقاف» held until [gate] completes, so the card can go away mid-action.
class _GatedPause extends FakeFeed {
  final gate = Completer<void>();

  @override
  Future<MyFeedListing> pauseListing(String id) async {
    await gate.future;
    return super.pauseListing(id);
  }
}

/// The owner's draft of [id] with the price or city swapped.
Future<FeedListingDraft> draftOf(FeedRepository repo, String id, {int? price, String? city}) async {
  final l = (await repo.myListing(id)).listing;
  return FeedListingDraft(
    typeId: l.type.id,
    title: l.title,
    description: l.description,
    quantity: l.quantity,
    minOrderQuantity: l.minOrderQuantity,
    unit: l.unit,
    unitWeightKg: l.unitWeightKg,
    priceHalalasPerUnit: price ?? l.priceHalalasPerUnit,
    city: city ?? l.city,
    location: l.location,
    imageMediaIds: [for (final i in l.images) i.mediaId],
    deliveryAvailable: l.deliveryAvailable,
    deliveryNotes: l.deliveryNotes,
  );
}

/// Create and apply wait for [gate].
class _SlowCreate extends FakeFeed {
  _SlowCreate(this.gate, {super.sellerStatus});

  final Future<void> gate;

  @override
  Future<MyFeedListing> createListing(FeedListingDraft draft, {required String idempotencyKey}) async {
    await gate;
    return super.createListing(draft, idempotencyKey: idempotencyKey);
  }

  @override
  Future<FeedSellerApplication> apply(FeedApplicationDraft draft) async {
    await gate;
    return super.apply(draft);
  }
}
