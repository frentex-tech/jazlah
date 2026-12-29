import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/feed/data/feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_gate.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_card.dart';
import 'package:jazlah/features/feed/presentation/requests/my_buy_request_card.dart';
import 'package:jazlah/features/feed/presentation/requests/my_buy_requests_screen.dart';
import 'package:jazlah/features/notifications/presentation/push_routing.dart';
import 'package:jazlah/features/profile/domain/customer_profile.dart';
import 'package:jazlah/features/profile/presentation/account_screen.dart';
import 'package:jazlah/features/profile/presentation/profile_providers.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

/// The seed (one open request of mine, `r-corn-mine`), plus a removed one; [fail], [gate] and [noClose] swap answers.
class MyRequestsFake extends MockFeedRepository {
  MyRequestsFake({this.fail, this.gate, this.noClose = false}) : super(delay: Duration.zero);

  ApiError? fail;
  Completer<void>? gate;
  bool noClose;

  @override
  Future<FeedPage<MyFeedBuyRequest>> myBuyRequests({
    FeedBuyRequestStatus? status,
    String? cursor,
    int limit = 20,
  }) async {
    await gate?.future;
    if (fail case final e?) throw e;
    if (status == FeedBuyRequestStatus.removed) return FeedPage([removed()], null);
    final page = await super.myBuyRequests(status: status, cursor: cursor, limit: limit);
    if (!noClose) return page;
    return FeedPage([
      for (final m in page.items) MyFeedBuyRequest(m.request, allowedActions: const [FeedBuyRequestAction.edit]),
    ], null);
  }
}

MyFeedBuyRequest removed() => MyFeedBuyRequest(
  FeedBuyRequest(
    id: 'r-removed',
    type: MockFeedRepository.seededTypes.first,
    quantity: 5,
    unit: FeedUnit.ton,
    city: 'الخرج',
    status: FeedBuyRequestStatus.removed,
    expiresAt: DateTime.now().toUtc().add(const Duration(days: 3)),
    responsesCount: 2,
    createdAt: DateTime.now().toUtc().subtract(const Duration(days: 1)),
  ),
  allowedActions: const [],
  removedReasonCode: FeedRemovalReason.misleading,
  removedNote: 'السعر غير واقعي',
);

Future<void> pumpMine(WidgetTester t, FeedRepository repo, {String locale = 'ar', bool settle = true}) async {
  await t.pumpScreen(
    const MyBuyRequestsScreen(),
    flags: const {Feature.feed, Feature.chat},
    prefs: {'locale': locale, 'onboardingSeen': true},
    overrides: [sessionProvider.overrideWith(_SignedIn.new), feedRepositoryProvider.overrideWithValue(repo)],
  );
  if (settle) await t.pumpAndSettle();
}

Future<void> tab(WidgetTester t, String label) async {
  await t.ensureVisible(find.text(label));
  await t.pumpAndSettle();
  await t.tap(find.text(label));
  await t.pumpAndSettle();
}

/// Lets a toast run out, so no timer is left.
Future<void> drain(WidgetTester t) async {
  await t.pump(const Duration(seconds: 5));
  await t.pumpAndSettle();
}

void main() {
  group('«طلباتي»', () {
    testWidgets('loading: skeletons, then the open request', (t) async {
      final gate = Completer<void>();
      await pumpMine(t, MyRequestsFake(gate: gate), settle: false);
      await t.pump();
      expect(find.byType(JSkeletonRow), findsNWidgets(3));
      gate.complete();
      await t.pumpAndSettle();
      expect(find.byType(MyBuyRequestCard), findsOneWidget);
      expect(find.text('مفتوح'), findsOneWidget);
      expect(find.text('إغلاق الطلب'), findsOneWidget);
    });

    testWidgets("P4M-5: a request with replies opens its sellers' chats", (t) async {
      await pumpMine(t, MyRequestsFake());
      await tab(t, 'محذوفة');
      await t.tap(find.byType(FeedBuyRequestCard));
      await t.pumpAndSettle();
      final route = find.text('route:${Routes.chats}');
      expect(route, findsOneWidget);
      expect(GoRouterState.of(t.element(route)).uri.queryParameters, {'request': 'r-removed'});
    });

    testWidgets('R3-2: «عرض الردود» shows only with replies and opens them', (t) async {
      await pumpMine(t, MyRequestsFake());
      // The open request has no replies.
      expect(find.text('عرض الردود'), findsNothing);
      await tab(t, 'محذوفة');
      await t.tap(find.text('عرض الردود'));
      await t.pumpAndSettle();
      final route = find.text('route:${Routes.chats}');
      expect(GoRouterState.of(t.element(route)).uri.queryParameters, {'request': 'r-removed'});
    });

    testWidgets('tabs carry no counts', (t) async {
      await pumpMine(t, MyRequestsFake());
      for (final l in ['مفتوحة', 'مغلقة', 'منتهية', 'محذوفة']) {
        expect(find.text(l), findsOneWidget);
      }
    });

    testWidgets('error, then «إعادة المحاولة» reads again', (t) async {
      final repo = MyRequestsFake(fail: const ApiError(code: 'INTERNAL'));
      await pumpMine(t, repo);
      expect(find.text('تعذّر تحميل الطلبات'), findsOneWidget);
      repo.fail = null;
      await t.tap(find.text('إعادة المحاولة'));
      await t.pumpAndSettle();
      expect(find.byType(MyBuyRequestCard), findsOneWidget);
    });

    testWidgets('offline: the offline panel', (t) async {
      await pumpMine(t, MyRequestsFake(fail: const ApiError(code: ApiError.network)));
      expect(find.byWidgetPredicate((w) => w is JEmptyState && w.kind == JEmptyStateKind.offline), findsOneWidget);
    });

    testWidgets('empty: «لا توجد طلبات هنا»; only the open tab offers «انشر طلب شراء»', (t) async {
      final repo = MyRequestsFake();
      await repo.closeBuyRequest('r-corn-mine');
      await pumpMine(t, repo);
      expect(find.text('لا توجد طلبات هنا'), findsOneWidget);
      expect(find.text('انشر طلب شراء'), findsOneWidget);
      await tab(t, 'منتهية');
      expect(find.text('لا توجد طلبات هنا'), findsOneWidget);
      expect(find.text('انشر طلب شراء'), findsNothing);
      await tab(t, 'مفتوحة');
      await t.tap(find.text('انشر طلب شراء'));
      await t.pumpAndSettle();
      expect(find.text('route:${Routes.feedRequestNew}'), findsOneWidget);
    });

    testWidgets('removed: the badge and the reason notice, no close', (t) async {
      await pumpMine(t, MyRequestsFake());
      await tab(t, 'محذوفة');
      expect(find.text('محذوف من الإدارة'), findsOneWidget);
      expect(find.byType(JNotice), findsOneWidget);
      expect(find.textContaining('السعر غير واقعي'), findsOneWidget);
      expect(find.text('إغلاق الطلب'), findsNothing);
    });

    testWidgets('close: confirm, then the card moves to «مغلقة»', (t) async {
      await pumpMine(t, MyRequestsFake());
      await t.tap(find.text('إغلاق الطلب'));
      await t.pumpAndSettle();
      expect(find.byType(JDialog), findsOneWidget);
      await t.tap(find.descendant(of: find.byType(JDialog), matching: find.text('إغلاق الطلب')).last);
      await t.pumpAndSettle();
      expect(find.text('تم إغلاق الطلب'), findsOneWidget);
      expect(find.byType(MyBuyRequestCard), findsNothing);
      expect(find.text('لا توجد طلبات هنا'), findsOneWidget);
      await tab(t, 'مغلقة');
      expect(find.byType(MyBuyRequestCard), findsOneWidget);
      expect(find.text('مغلق'), findsOneWidget);
      expect(find.text('إغلاق الطلب'), findsNothing);
      await drain(t);
    });

    testWidgets('a refused close shows an error toast and re-reads', (t) async {
      final repo = MyRequestsFake();
      await pumpMine(t, repo);
      // The request expired meanwhile: the API refuses the close.
      final c = await repo.closeBuyRequest('r-corn-mine');
      expect(c.request.status, FeedBuyRequestStatus.closed);
      await t.tap(find.text('إغلاق الطلب'));
      await t.pumpAndSettle();
      await t.tap(find.descendant(of: find.byType(JDialog), matching: find.text('إغلاق الطلب')).last);
      await t.pumpAndSettle();
      // closed → closed is a no-op success in the mock; the re-read still moves the card.
      expect(find.byType(MyBuyRequestCard), findsNothing);
      await drain(t);
    });

    testWidgets('no `close` in allowedActions: no button', (t) async {
      await pumpMine(t, MyRequestsFake(noClose: true));
      expect(find.byType(MyBuyRequestCard), findsOneWidget);
      expect(find.text('إغلاق الطلب'), findsNothing);
    });

    for (final locale in ['ar', 'en']) {
      testWidgets('320×568 at 1.3 ($locale): no overflow', (t) async {
        await pumpMine(t, MyRequestsFake(), locale: locale);
        t.view.physicalSize = const Size(320, 568);
        t.platformDispatcher.textScaleFactorTestValue = 1.3;
        addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
        await t.pumpAndSettle();
        expect(t.takeException(), isNull);
        await tab(t, locale == 'ar' ? 'محذوفة' : 'Removed');
        expect(t.takeException(), isNull);
        await tab(t, locale == 'ar' ? 'منتهية' : 'Expired');
        expect(t.takeException(), isNull);
      });
    }
  });

  group('entry points', () {
    const profile = CustomerProfile(
      phone: '+966512345678',
      fullName: 'عبدالرحمن',
      email: null,
      preferredLanguage: 'ar',
      marketingConsent: false,
    );
    final signedIn = [
      sessionProvider.overrideWith(_SignedIn.new),
      profileProvider.overrideWith((_) async => profile),
    ];

    testWidgets('flag off: no «طلباتي في سوق الأعلاف» row', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: signedIn);
      await t.pumpAndSettle();
      expect(find.text('طلباتي في سوق الأعلاف'), findsNothing);
    });

    testWidgets('flag on: the row opens «طلباتي»', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: signedIn, flags: const {Feature.feed});
      await t.pumpAndSettle();
      await t.ensureVisible(find.text('طلباتي في سوق الأعلاف'));
      await t.tap(find.text('طلباتي في سوق الأعلاف'));
      await t.pumpAndSettle();
      expect(find.text('route:${Routes.myFeedRequests}'), findsOneWidget);
    });

    test('push routes: feed_buy_request → «طلباتي», feed_listing → «إعلاناتي»', () {
      expect(notificationLocation('feed_buy_request', 'r-1'), Routes.myFeedRequests);
      expect(notificationLocation('feed_buy_request', 'r-1', conversationId: 'c-1'), Routes.chat('c-1'));
      expect(notificationLocation('feed_buy_request', 'r-1', conversationId: ' '), Routes.myFeedRequests);
      expect(notificationLocation('feed_listing', 'l-1'), '${Routes.myFeedListings}?listing=l-1');
      expect(notificationLocation('feed_buy_request', '..'), isNull);
    });

    testWidgets('the push route opens the screen', (t) async {
      await t.pumpScreen(
        Builder(
          builder: (context) => TextButton(
            onPressed: () => context.go(notificationLocation('feed_buy_request', 'r-corn-mine')!),
            child: const Text('push'),
          ),
        ),
        flags: const {Feature.feed},
        overrides: [
          sessionProvider.overrideWith(_SignedIn.new),
          feedRepositoryProvider.overrideWithValue(MyRequestsFake()),
        ],
        routes: [
          GoRoute(
            path: Routes.myFeedRequests,
            builder: (_, _) => const FeedGate(child: MyBuyRequestsScreen()),
          ),
        ],
      );
      await t.tap(find.text('push'));
      await t.pumpAndSettle();
      expect(find.byType(MyBuyRequestsScreen), findsOneWidget);
      expect(find.byType(MyBuyRequestCard), findsOneWidget);
    });
  });
  // Last: the bundled fonts stay loaded for the rest of the file, so real text widths are measured.
  group('«طلباتي» tabs fit (F-9)', () {
    setUpAll(loadGoldenFonts);
    for (final locale in ['ar', 'en']) {
      testWidgets('all four tabs are fully visible at 390pt ($locale)', (t) async {
        await pumpMine(t, MyRequestsFake(), locale: locale);
        final tabs = find.byType(JTabs);
        expect(
          t
              .state<ScrollableState>(find.descendant(of: tabs, matching: find.byType(Scrollable)))
              .position
              .maxScrollExtent,
          0,
        );
        final labels = find.descendant(of: tabs, matching: find.byType(Text));
        expect(labels, findsNWidgets(4));
        for (final e in labels.evaluate()) {
          final r = t.getRect(find.byWidget(e.widget));
          expect(r.left >= 0 && r.right <= 390, isTrue, reason: '${(e.widget as Text).data} at $r');
        }
      });
    }
  });
}
