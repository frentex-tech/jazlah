// The v1.1 Part 2 QA findings for the customer app (#644), one group each.
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/api/api_client.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/cms/data/cms_repository.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:jazlah/features/cms/presentation/cms_providers.dart';
import 'package:jazlah/features/complaints/data/complaints_repository.dart';
import 'package:jazlah/features/complaints/domain/complaint.dart';
import 'package:jazlah/features/complaints/presentation/complaints_providers.dart';
import 'package:jazlah/features/complaints/presentation/complaints_screen.dart';
import 'package:jazlah/features/complaints/presentation/new_complaint_screen.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/profile/domain/customer_profile.dart';
import 'package:jazlah/features/profile/presentation/account_screen.dart';
import 'package:jazlah/features/profile/presentation/profile_providers.dart';
import 'package:jazlah/features/ratings/data/ratings_repository.dart';
import 'package:jazlah/features/ratings/presentation/ratings_providers.dart';
import 'package:jazlah/l10n/app_localizations_ar.dart';

import '../helpers/fake_api.dart';
import '../helpers/fakes.dart';
import '../helpers/golden_fonts.dart';
import '../helpers/order_fakes.dart';
import '../helpers/pump_screen.dart';

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

/// The seeded resolved complaint, its refund sent to [card] or the wallet; or rejected.
class _Complaints extends MockComplaintsRepository {
  _Complaints({this.card = false, this.rejected = false}) : super(delay: Duration.zero);

  final bool card;
  final bool rejected;

  @override
  Future<Complaint> get(String id) async {
    final c = await super.get(id);
    return Complaint(
      id: c.id,
      number: c.number,
      orderId: c.orderId,
      orderNumber: c.orderNumber,
      type: c.type,
      status: rejected ? ComplaintStatus.rejected : c.status,
      description: c.description,
      photos: c.photos,
      createdAt: c.createdAt,
      resolution: rejected ? 'لم يثبت النقص' : null,
      refundHalalas: rejected ? null : c.refundHalalas,
      refundToCard: card,
    );
  }
}

/// The FAQ written, About not.
class _FaqOnly extends MockCmsRepository {
  _FaqOnly() : super(delay: Duration.zero);

  @override
  Future<CmsPage> page(PageSlug slug) async =>
      slug == PageSlug.faq ? super.page(slug) : throw const ApiError(code: 'NOT_FOUND');
}

void main() {
  final ar = AppLocalizationsAr();
  const on = {Feature.complaints};

  group('U-8 the refund destination', () {
    // The refundDestination mapping: test/features/orders/part1_api_test.dart.
    for (final card in [true, false]) {
      testWidgets('a resolved complaint says where the money went (${card ? 'card' : 'wallet'})', (t) async {
        await pumpOrderScreen(
          t,
          const ComplaintScreen(id: 'c-1987'),
          status: OrderStatus.delivered,
          flags: on,
          overrides: [complaintsRepositoryProvider.overrideWithValue(_Complaints(card: card))],
        );
        await t.pumpAndSettle();
        expect(find.textContaining('إلى بطاقتك'), card ? findsOneWidget : findsNothing);
        expect(find.textContaining('إلى محفظتك'), card ? findsNothing : findsOneWidget);
        expect(find.text('قرار الاسترداد'), findsOneWidget);
      });
    }

    testWidgets('a rejected complaint has its own heading', (t) async {
      await pumpOrderScreen(
        t,
        const ComplaintScreen(id: 'c-1987'),
        status: OrderStatus.delivered,
        flags: on,
        overrides: [complaintsRepositoryProvider.overrideWithValue(_Complaints(rejected: true))],
      );
      await t.pumpAndSettle();
      expect(find.text('قرار الشكوى'), findsOneWidget);
      expect(find.text('قرار الاسترداد'), findsNothing);
    });
  });

  group('U-9 the complaint description', () {
    Future<MockComplaintsRepository> open(WidgetTester t, {MockComplaintsRepository? repo}) async {
      final r = repo ?? MockComplaintsRepository(orderNumber: (_) => '10455', delay: Duration.zero);
      await pumpOrderScreen(
        t,
        const NewComplaintScreen(orderId: 'o-1'),
        status: OrderStatus.delivered,
        flags: on,
        overrides: [complaintsRepositoryProvider.overrideWithValue(r)],
      );
      await t.tap(find.text('جودة المنتج'));
      return r;
    }

    testWidgets('under 10 characters: a hint and a counter, and sending is off', (t) async {
      final repo = await open(t);
      await t.enterText(find.byType(EditableText), 'سيء');
      await t.pump();
      expect(find.text('اكتب 10 أحرف على الأقل · 3/1000'), findsOneWidget);
      await t.tap(find.text('إرسال الشكوى'));
      await t.pumpAndSettle();
      expect(await repo.list(), hasLength(1), reason: 'only the seeded one');

      await t.enterText(find.byType(EditableText), 'اللحم غير طازج');
      await t.pump();
      expect(find.text('14/1000'), findsOneWidget);
    });

    testWidgets('caps at 1000 characters', (t) async {
      await open(t);
      await t.enterText(find.byType(EditableText), 'ل' * 1200);
      await t.pump();
      expect(find.text('1000/1000'), findsOneWidget);
    });

    testWidgets("VALIDATION_FAILED on description shows on the field until it's edited", (t) async {
      await open(t, repo: _Refusing());
      await t.enterText(find.byType(EditableText), 'اللحم غير طازج');
      await t.pump();
      await t.tap(find.text('إرسال الشكوى'));
      await t.pumpAndSettle();
      expect(find.text('اكتب وصفًا من 10 إلى 1000 حرف'), findsOneWidget);
      expect(find.textContaining('تعذّر إرسال الشكوى'), findsNothing);
      await t.enterText(find.byType(EditableText), 'اللحم غير طازج أبدًا');
      await t.pump();
      expect(find.text('اكتب وصفًا من 10 إلى 1000 حرف'), findsNothing);
    });
  });

  group('U-10 FAQ and About in the menu', () {
    const profile = CustomerProfile(
      phone: '+966512345678',
      fullName: 'عبدالرحمن',
      email: null,
      preferredLanguage: 'ar',
      marketingConsent: false,
    );

    Future<void> account(WidgetTester t, {required Set<Feature> flags, CmsRepository? cms}) async {
      await t.pumpScreen(
        const AccountScreen(),
        overrides: [
          sessionProvider.overrideWith(_SignedIn.new),
          profileProvider.overrideWith((_) async => profile),
          cmsRepositoryProvider.overrideWithValue(cms ?? _FaqOnly()),
        ],
        flags: flags,
      );
      await t.pumpAndSettle();
    }

    testWidgets('only a written page shows', (t) async {
      await account(t, flags: {Feature.content});
      await t.scrollUntilVisible(find.text('الشروط والأحكام'), 200);
      expect(find.text('الأسئلة الشائعة'), findsOneWidget);
      expect(find.text('عن جزلة'), findsNothing, reason: 'not written: the website has no such page');
    });

    testWidgets('with content off neither shows; terms and privacy stay', (t) async {
      await account(t, flags: const {});
      await t.scrollUntilVisible(find.text('الشروط والأحكام'), 200);
      expect(find.text('سياسة الخصوصية'), findsOneWidget);
      expect(find.text('الأسئلة الشائعة'), findsNothing);
      expect(find.text('عن جزلة'), findsNothing);
    });
  });

  group('U-11 a feature turned off', () {
    testWidgets('FEATURE_DISABLED: «الخدمة غير متاحة حاليًا» and back, no retry', (t) async {
      await t.pumpPushed(
        Scaffold(
          body: CatalogErrorPanel(
            error: const ApiError(code: 'FEATURE_DISABLED'),
            title: 'x',
            body: 'y',
            onRetry: () => fail('no retry for a feature turned off'),
          ),
        ),
      );
      expect(find.text('الخدمة غير متاحة حاليًا'), findsOneWidget);
      expect(find.text('إعادة المحاولة'), findsNothing);
      await t.tap(find.text('رجوع'));
      await t.pumpAndSettle();
      expect(find.text('root'), findsOneWidget);
    });

    test('a FEATURE_DISABLED answer asks for the flags again', () async {
      var refreshed = 0;
      final api = buildApi(
        baseUrl: 'https://api.test',
        tokens: MemoryTokens(),
        languageCode: () => 'ar',
        onSessionEnded: () {},
        onFeatureDisabled: () => refreshed++,
      );
      api.dio.httpClientAdapter = FakeHttp(
        (r) => r.path.contains('wallet') ? apiError(403, 'FEATURE_DISABLED') : apiError(404, 'NOT_FOUND'),
      );
      await expectLater(api.dio.get<Object>('/v1/customer/wallet'), throwsA(isA<DioException>()));
      await expectLater(api.dio.get<Object>('/v1/customer/other'), throwsA(isA<DioException>()));
      expect(refreshed, 1);
    });

    test('the flags are read again when asked (app resume, FEATURE_DISABLED)', () async {
      var reads = 0;
      final c = ProviderContainer(
        overrides: [
          featureMocksProvider.overrideWithValue(false),
          apiOn(
            FakeHttp((_) {
              reads++;
              return clientSettingsJson()
                ..['features'] = {...clientSettingsJson()['features']! as Map<String, Object?>, 'wallet': reads == 1};
            }),
          ),
        ],
      );
      addTearDown(c.dispose);
      final sub = c.listen(featureFlagsProvider, (_, _) {});
      addTearDown(sub.close);
      expect(await c.read(featureFlagsProvider.future), {Feature.wallet});
      c.read(settingsRefreshProvider.notifier).fire();
      expect(await c.read(featureFlagsProvider.future), isEmpty);
      expect(reads, 2);
    });

    testWidgets('the rating sheet closes with the notice', (t) async {
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.delivered,
        flags: const {Feature.ratings},
        overrides: [ratingsRepositoryProvider.overrideWithValue(_RatingsOff())],
      );
      await t.tap(find.bySemanticsLabel('الطلب 5 من 5'));
      await t.tap(find.bySemanticsLabel('المتجر 5 من 5'));
      await t.pump();
      await t.tap(find.text('إرسال التقييم'));
      for (var i = 0; i < 4; i++) {
        await t.pump(const Duration(milliseconds: 250));
      }
      expect(find.text('كيف كان طلبك؟'), findsNothing);
      expect(find.text('الخدمة غير متاحة حاليًا'), findsOneWidget);
    });
  });

  group('U-12 Arabic wording', () {
    test('points and shares in the right plural', () {
      expect(ar.menuPointsValue(1), 'نقطة واحدة');
      expect(ar.menuPointsValue(2), 'نقطتين');
      expect(ar.menuPointsValue(5), '5 نقاط');
      expect(ar.menuPointsValue(11), '11 نقطة');
      expect(ar.menuPointsValue(100), '100 نقطة');
      expect(ar.pointsPlusUnit(3), '+3 نقاط');
      expect(ar.ratingPoints(20), '+20 نقطة عند التقييم');
      expect(ar.storyPointsOnPublish(2), '+نقطتين عند النشر');
      expect(ar.charityEarned(1), 'كسبت نقطة واحدة');
      expect(ar.pointsExpiring(4, '31 ديسمبر'), 'تنتهي 4 نقاط في 31 ديسمبر');
      expect(ar.charitySharesOf(1, 7), '1 من 7 أسهم');
      expect(ar.charitySharesOf(3, 14), '3 من 14 سهم');
    });

    test('one spelling and register', () {
      expect(ar.ratingThanks, 'شكرًا لتقييمك');
      expect(ar.charityForWhom, 'عمّن هذه الصدقة؟');
      expect(ar.pointsWorth('24.00 ر.س'), 'قيمتها 24.00 ر.س');
      expect(ar.pointsCharityBody, 'لكل مساهمة');
      expect(ar.complaintReviewEta, 'نراجع شكواك ونرد عليك في أقرب وقت');
    });
  });

  group('U-15 the delivered-order footer on a 360dp phone', () {
    // The real fonts: the test font draws each letter a full em wide.
    setUpAll(loadGoldenFonts);

    testWidgets('rate, report and share: one per row, nothing cut', (t) async {
      await deliveredAt360(t);
      final rate = t.getRect(find.widgetWithText(JButton, 'قيّم طلبك'));
      final report = t.getRect(find.widgetWithText(JButton, 'الإبلاغ عن مشكلة'));
      final share = t.getRect(find.widgetWithText(JButton, 'شارك قصتك'));
      expect(rate.width, greaterThan(300), reason: 'full width');
      expect(report.top, greaterThan(rate.bottom));
      expect(share.top, greaterThan(report.bottom));
      expect(share.width, rate.width);
      for (final label in ['قيّم طلبك', 'الإبلاغ عن مشكلة', 'شارك قصتك']) {
        expect(t.renderObject<RenderParagraph>(find.text(label)).didExceedMaxLines, isFalse, reason: label);
      }
      expect(t.takeException(), isNull);
    });
  });
}

class _Refusing extends MockComplaintsRepository {
  _Refusing() : super(orderNumber: (_) => '10455', delay: Duration.zero);

  @override
  Future<Complaint> create({
    required String orderId,
    required ComplaintType type,
    required String description,
    required List<String> photos,
    String? idempotencyKey,
  }) async => throw const ApiError(
    code: 'VALIDATION_FAILED',
    details: [
      {'field': 'description', 'issue': 'minLength'},
    ],
  );
}

class _RatingsOff extends MockRatingsRepository {
  _RatingsOff() : super(delay: Duration.zero);

  @override
  Future<void> rate(String orderId, OrderRating rating) async => throw const ApiError(code: 'FEATURE_DISABLED');
}
