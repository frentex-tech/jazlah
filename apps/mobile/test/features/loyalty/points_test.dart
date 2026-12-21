import 'package:dio/dio.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazla_api/jazla_api.dart' show JazlaApi;
import 'package:jazlah/app/theme/tokens.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/loyalty/data/loyalty_repository.dart';
import 'package:jazlah/features/loyalty/domain/points.dart';
import 'package:jazlah/features/loyalty/presentation/loyalty_providers.dart';
import 'package:jazlah/features/loyalty/presentation/points_screens.dart';
import 'package:jazlah/features/profile/domain/customer_profile.dart';
import 'package:jazlah/features/profile/presentation/account_screen.dart';
import 'package:jazlah/features/profile/presentation/profile_providers.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/pump_screen.dart';

/// openapi: PointsResponseDto.
Map<String, Object?> pointsJson({int balance = 240, int expiring = 60, int rating = 20}) => {
  'balancePoints': balance,
  'balanceValueHalalas': balance * 10,
  'expiringPoints': expiring,
  'expiringAt': expiring > 0 ? '2026-12-31T20:59:00Z' : null,
  'tier': {
    'current': 'silver',
    'nextTier': 'gold',
    'pointsToNext': 4760,
    'earnedPoints12m': 240,
    'nextThreshold': 5000,
  },
  'pointsPerRiyal': 1,
  'halalasPerPoint': 10,
  'minimumRedeemPoints': 500,
  'maxRedeemPercent': 50,
  'bonusActions': [
    {'action': 'story_published', 'points': 50},
    {'action': 'rating', 'points': rating},
    {'action': 'referral', 'points': 0},
    {'action': 'something_new', 'points': 30},
  ],
};

/// openapi: PointsTransactionResponseDto.
Map<String, Object?> moveJson(String id, String type, int points, String at, {String? orderId, String? note}) => {
  'id': id,
  'type': type,
  'points': points,
  'balanceAfterPoints': 240,
  'orderId': orderId,
  'orderNumber': orderId == null ? null : 'JZ-261218-0001',
  'orderAmountHalalas': orderId == null ? null : 19150,
  'note': note,
  'expiresAt': null,
  'createdAt': at,
};

JazlaApi _api(FakeHttp http) => JazlaApi(dio: Dio(BaseOptions(baseUrl: 'https://api.test'))..httpClientAdapter = http);

FakeHttp pointsApi({Object? points, Object? page}) => FakeHttp((r) {
  if (r.path == '/v1/customer/points') return points ?? pointsJson();
  if (r.path == '/v1/customer/points/transactions') return page ?? {'items': <Object>[], 'nextCursor': null};
  return notImplemented('test');
});

void main() {
  group('نقاطي', () {
    testWidgets('the balance, its worth, what expires and how to earn (only the actions left on)', (t) async {
      await t.pumpScreen(const PointsScreen(), overrides: [apiOn(pointsApi())], flags: {Feature.loyalty});
      await t.pumpAndSettle();
      expect(find.text('240'), findsOneWidget);
      expect(find.text('المستوى الفضي'), findsOneWidget, reason: 'the tier from the API (#557)');
      expect(find.text('باقي 4760 نقطة للمستوى الذهبي · قيمتها 24.00 ر.س'), findsOneWidget);
      expect(find.text('تنتهي 60 نقطة في 31 ديسمبر'), findsOneWidget);
      expect(find.text('+نقطة واحدة'), findsOneWidget);
      expect(find.text('انشر قصة استلام'), findsOneWidget);
      expect(find.text('+50'), findsOneWidget);
      expect(find.text('+20'), findsOneWidget);
      expect(find.text('ادعُ صديقًا'), findsNothing, reason: 'referral is off (0 points)');
      expect(find.text('+30'), findsNothing, reason: 'an action the app does not know');
      await t.tap(find.text('سجل النقاط'));
      await t.pumpAndSettle();
      expect(find.text('route:/account/points/history'), findsOneWidget);
    });

    testWidgets('the tier and the way to the next, when the API sends one', (t) async {
      await t.pumpScreen(
        const PointsScreen(),
        overrides: [
          pointsProvider.overrideWith(
            (_) async => const PointsSummary(
              balance: 240,
              valueHalalas: 2400,
              expiringPoints: 0,
              pointsPerRiyal: 1,
              bonuses: {},
              tier: PointsTier(
                current: 'silver',
                next: 'gold',
                pointsToNext: 260,
                earnedPoints12m: 740,
                nextThreshold: 1000,
              ),
            ),
          ),
        ],
        flags: {Feature.loyalty},
      );
      await t.pumpAndSettle();
      expect(find.text('المستوى الفضي'), findsOneWidget);
      expect(find.text('باقي 260 نقطة للمستوى الذهبي · قيمتها 24.00 ر.س'), findsOneWidget);
      expect(find.textContaining('تنتهي'), findsNothing);
      // 740 of 1000 in 12 months: 5 of the 7 segments gold.
      bool segment(Widget w, Color c) =>
          w is Container && w.constraints?.maxHeight == 6 && (w.decoration as BoxDecoration?)?.color == c;
      expect(find.byWidgetPredicate((w) => segment(w, JColors.gold)), findsNWidgets(5));
      expect(find.byWidgetPredicate((w) => segment(w, JColors.paper)), findsNWidgets(2));
    });

    testWidgets('Sahm Al-Khair earns points per contribution', (t) async {
      await t.pumpScreen(
        const PointsScreen(),
        overrides: [
          pointsProvider.overrideWith(
            (_) async => const PointsSummary(
              balance: 0,
              valueHalalas: 0,
              expiringPoints: 0,
              pointsPerRiyal: 0,
              bonuses: {'charity_contribution': 10},
            ),
          ),
        ],
        flags: {Feature.loyalty},
      );
      await t.pumpAndSettle();
      expect(find.text('ساهم في سهم الخير'), findsOneWidget);
      expect(find.text('لكل مساهمة'), findsOneWidget);
      expect(find.text('+10'), findsOneWidget);
    });

    testWidgets('an error offers to retry', (t) async {
      await t.pumpScreen(
        const PointsScreen(),
        overrides: [apiOn(pointsApi(points: apiError(500, 'INTERNAL_ERROR')))],
        flags: {Feature.loyalty},
      );
      await t.pumpAndSettle();
      expect(find.text('تعذّر تحميل النقاط'), findsOneWidget);
      expect(find.text('إعادة المحاولة'), findsOneWidget);
    });
  });

  group('سجل النقاط', () {
    final page = {
      'items': [
        moveJson('5', 'redeem', -200, '2026-11-13T09:00:00Z'),
        moveJson('4', 'earn', 338, '2026-11-11T09:00:00Z', orderId: 'o-9'),
        moveJson('3', 'admin_credit', 92, '2026-11-02T09:00:00Z', note: 'تعويض عن تأخير'),
        moveJson('2', 'expire', -40, '2026-10-31T09:00:00Z'),
      ],
      'nextCursor': null,
    };

    testWidgets('by month, the filters, and an order movement opens the order', (t) async {
      await t.pumpScreen(
        const PointsHistoryScreen(),
        overrides: [apiOn(pointsApi(page: page))],
        flags: {Feature.loyalty},
      );
      await t.pumpAndSettle();
      expect(find.text('نوفمبر 2026'), findsOneWidget);
      expect(find.text('أكتوبر 2026'), findsOneWidget);
      expect(find.text('−200'), findsOneWidget);
      expect(find.text('+338'), findsOneWidget);
      expect(find.text('2 نوفمبر · تعويض عن تأخير'), findsOneWidget);
      expect(find.text('نقاط منتهية'), findsOneWidget);

      await t.tap(find.text('مكتسبة'));
      await t.pump();
      expect(find.text('−200'), findsNothing);
      expect(find.text('نقاط منتهية'), findsNothing);
      expect(find.text('+92'), findsOneWidget);

      await t.tap(find.text('مستبدلة'));
      await t.pump();
      expect(find.text('استبدال نقاط'), findsOneWidget);
      expect(find.text('+338'), findsNothing);

      await t.tap(find.text('الكل'));
      await t.pump();
      expect(find.text('11 نوفمبر · 191.50 ر.س'), findsOneWidget, reason: 'the order amount from the API (#557)');
      await t.tap(find.text('طلب #JZ-261218-0001'));
      await t.pumpAndSettle();
      expect(find.text('route:/orders/o-9'), findsOneWidget);
    });

    testWidgets('empty', (t) async {
      await t.pumpScreen(const PointsHistoryScreen(), overrides: [apiOn(pointsApi())], flags: {Feature.loyalty});
      await t.pumpAndSettle();
      expect(find.text('لا حركات نقاط بعد'), findsOneWidget);
    });

    testWidgets('the order number and amount once the API sends them', (t) async {
      await t.pumpScreen(
        const PointsHistoryScreen(),
        overrides: [
          pointsPageProvider(null).overrideWith(
            (_) async => PointsPage(
              items: [
                PointsMove(
                  id: '1',
                  type: 'earn',
                  points: 338,
                  createdAt: DateTime.utc(2026, 11, 11, 9),
                  orderId: 'o-9',
                  orderNumber: '10482',
                  orderAmountHalalas: 33800,
                ),
              ],
            ),
          ),
        ],
        flags: {Feature.loyalty},
      );
      await t.pumpAndSettle();
      expect(find.text('طلب #10482'), findsOneWidget);
      expect(find.text('11 نوفمبر · 338.00 ر.س'), findsOneWidget);
    });
  });

  test('redeemable: the balance, capped at the share of the items, and nothing under the minimum', () {
    PointsSummary p(int balance, {int perPoint = 1}) => PointsSummary(
      balance: balance,
      valueHalalas: 0,
      expiringPoints: 0,
      pointsPerRiyal: 1,
      bonuses: const {},
      halalasPerPoint: perPoint,
      minimumRedeemPoints: 500,
      maxRedeemPercent: 50,
    );
    expect(p(4000).redeemable(10800), 4000);
    expect(p(9000).redeemable(10800), 5400);
    expect(p(9000, perPoint: 10).redeemable(10800), 540);
    expect(p(400).redeemable(10800), isNull);
    expect(p(9000).redeemable(800), isNull, reason: 'the share of a small order is under the minimum');
  });

  group('account menu', () {
    const profile = CustomerProfile(
      phone: '+966512345678',
      fullName: 'عبدالرحمن',
      email: null,
      preferredLanguage: 'ar',
      marketingConsent: false,
    );
    List<dynamic> overrides() => [
      sessionProvider.overrideWith(_SignedIn.new),
      profileProvider.overrideWith((_) async => profile),
      apiOn(pointsApi()),
    ];

    testWidgets('no points row while the flag is off (build 4)', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: overrides());
      await t.pumpAndSettle();
      expect(find.text('نقاط جزلة'), findsNothing);
    });

    testWidgets('the points row with the balance when the flag is on', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: overrides(), flags: {Feature.loyalty});
      await t.pumpAndSettle();
      await t.pump(const Duration(milliseconds: 100));
      await t.pumpAndSettle();
      final row = find.text('نقاط جزلة');
      await t.scrollUntilVisible(row, 100, scrollable: find.byType(Scrollable).first);
      expect(find.text('240 نقطة'), findsOneWidget);
      await t.tap(row);
      await t.pumpAndSettle();
      expect(find.text('route:/account/points'), findsOneWidget);
    });
  });

  test('the tier progress is the 12-month points over the next threshold', () async {
    final t = (await ApiLoyaltyRepository(_api(pointsApi())).summary()).tier!;
    expect((t.earnedPoints12m, t.nextThreshold), (240, 5000));
    expect(t.progress, closeTo(0.048, 1e-9));
    const past = PointsTier(
      current: 'silver',
      next: 'gold',
      pointsToNext: 0,
      earnedPoints12m: 5200,
      nextThreshold: 5000,
    );
    expect(past.progress, 1, reason: 'clamped until the level is recomputed');
  });

  test('the top tier has no next level; an unknown level hides the tier', () async {
    final top = {
      ...pointsJson(),
      'tier': {
        'current': 'platinum',
        'nextTier': null,
        'pointsToNext': null,
        'earnedPoints12m': 15000,
        'nextThreshold': null,
      },
    };
    final p = await ApiLoyaltyRepository(_api(pointsApi(points: top))).summary();
    expect(p.tier!.current, 'platinum');
    expect(p.tier!.next, isNull);
    expect(p.tier!.progress, isNull, reason: 'no bar at the top level');
    final odd = {
      ...pointsJson(),
      'tier': {
        'current': 'diamond',
        'nextTier': null,
        'pointsToNext': null,
        'earnedPoints12m': 15000,
        'nextThreshold': null,
      },
    };
    expect((await ApiLoyaltyRepository(_api(pointsApi(points: odd))).summary()).tier, isNull);
  });
}

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}
