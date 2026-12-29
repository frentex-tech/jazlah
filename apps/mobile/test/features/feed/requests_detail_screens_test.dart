import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/feed/data/feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/feed_widgets.dart';
import 'package:jazlah/features/feed/presentation/listing/listing_detail_screen.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_card.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_form_screen.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_requests_screen.dart';

import '../../helpers/pump_screen.dart';

const mineListingId = '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21';
const hailListingId = 'l-barley-hail';

/// The screen's list (text fields and the map have scrollables of their own).
final Finder _list = find.byType(Scrollable).first;

/// The contract's seed (real clock, so «قبل 5 ساعات» stays true); [fail] fails the board and the detail.
class RequestsFake extends MockFeedRepository {
  RequestsFake({super.sellerStatus, this.fail, this.empty = false, this.blocked = false}) : super(delay: Duration.zero);

  ApiError? fail;
  bool empty;
  bool blocked;
  ApiError? respondError;
  ApiError? createError;

  /// Holds a create in flight until completed.
  Completer<void>? createGate;

  /// Holds `respond` until completed (a double tap lands while it is in flight).
  Completer<void>? respondGate;
  int responds = 0;

  /// Requests the server has closed: they leave the board on the next read.
  final closed = <String>{};
  final drafts = <(FeedBuyRequestDraft, String)>[];

  @override
  Future<FeedPage<FeedBuyRequest>> buyRequests({
    String? typeId,
    String? city,
    GeoPoint? near,
    FeedSort sort = FeedSort.newest,
    String? cursor,
    int limit = 20,
  }) async {
    if (fail case final e?) throw e;
    if (empty) return const FeedPage([], null, totalCount: 0);
    final page = await super.buyRequests(
      typeId: typeId,
      city: city,
      near: near,
      sort: sort,
      cursor: cursor,
      limit: limit,
    );
    return FeedPage(
      [
        for (final r in page.items)
          if (!closed.contains(r.id)) r,
      ],
      page.nextCursor,
      totalCount: page.totalCount,
    );
  }

  @override
  Future<FeedConversation> respond(String requestId) async {
    responds++;
    await respondGate?.future;
    if (respondError case final e?) throw e;
    return super.respond(requestId);
  }

  @override
  Future<MyFeedBuyRequest> createBuyRequest(FeedBuyRequestDraft draft, {required String idempotencyKey}) async {
    drafts.add((draft, idempotencyKey));
    await createGate?.future;
    if (createError case final e?) throw e;
    return super.createBuyRequest(draft, idempotencyKey: idempotencyKey);
  }

  Future<FeedListingDetail> _detail(Future<FeedListingDetail> Function() read) async {
    if (fail case final e?) throw e;
    final d = await read();
    return blocked ? FeedListingDetail(d.listing, isMine: false, canChat: false, blockedByMe: true) : d;
  }

  @override
  Future<FeedListingDetail> listingDetail(String id, {GeoPoint? near}) =>
      _detail(() => super.listingDetail(id, near: near));

  @override
  Future<FeedListing> listing(String id, {GeoPoint? near}) async {
    if (fail case final e?) throw e;
    return super.listing(id, near: near);
  }
}

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

/// The chat, report, unblock and phone seams, recorded.
class FeedCalls {
  final chats = <String>[];
  final reports = <String>[];
  final unblocks = <String>[];
  final launched = <Uri>[];

  List<dynamic> overrides() => [
    feedChatProvider.overrideWithValue((context, ref, {required contextType, required contextId}) async {
      chats.add('$contextType:$contextId');
    }),
    feedReportProvider.overrideWithValue((context, ref, {required targetType, required targetId}) async {
      reports.add('$targetType:$targetId');
      return true;
    }),
    feedUnblockProvider.overrideWithValue((ref, id) async => unblocks.add(id)),
    urlLauncherProvider.overrideWithValue((uri) async {
      launched.add(uri);
      return true;
    }),
  ];
}

Future<void> pumpRequests(
  WidgetTester t,
  Widget screen,
  RequestsFake repo, {
  bool signedIn = false,
  FeedCalls? calls,
  bool pushed = false,
  String locale = 'ar',
  Map<String, Object>? near,
}) async {
  final overrides = [
    feedRepositoryProvider.overrideWithValue(repo),
    if (signedIn) sessionProvider.overrideWith(_SignedIn.new),
    ...?calls?.overrides(),
  ];
  await t.pumpScreen(
    // Pushed over a board-like page with its own Scaffold, so the screen pops back and a toast has a place.
    pushed
        ? Scaffold(
            body: Builder(
              builder: (context) => TextButton(onPressed: () => context.push('/pushed'), child: const Text('root')),
            ),
          )
        : screen,
    flags: const {Feature.feed, Feature.chat},
    overrides: overrides,
    prefs: {'locale': locale, 'onboardingSeen': true, if (near != null) 'location.selected': jsonEncode(near)},
    routes: [if (pushed) GoRoute(path: '/pushed', builder: (_, _) => screen)],
  );
  if (pushed) await t.tap(find.text('root'));
  await t.pumpAndSettle();
}

Future<void> _smallScreen(WidgetTester t, Future<void> Function() pump) async {
  t.platformDispatcher.textScaleFactorTestValue = 1.3;
  addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
  await pump();
  t.view.physicalSize = const Size(320, 568);
  await t.pumpAndSettle();
  expect(t.takeException(), isNull);
  await t.drag(find.byType(Scrollable).first, const Offset(0, -2000));
  await t.pumpAndSettle();
  expect(t.takeException(), isNull);
}

void main() {
  test('the budget is SAR with up to 2 decimals, sent as halalas', () {
    expect(parseBudgetHalalas('1850.00'), 185000);
    expect(parseBudgetHalalas('1850.5'), 185050);
    expect(parseBudgetHalalas('12'), 1200);
    expect(parseBudgetHalalas('0'), isNull);
    expect(parseBudgetHalalas('1.234'), isNull);
    expect(parseBudgetHalalas('1000001'), isNull);
    expect(parseBudgetHalalas('abc'), isNull);
    expect(parseBudgetHalalas('١٢٠٠٫٥٠'), 120050);
  });

  group('board', () {
    testWidgets('default: type chips, cards with title, badge and meta, the CTA', (t) async {
      await pumpRequests(t, const BuyRequestsScreen(), RequestsFake());
      expect(find.text('طلبات الشراء'), findsOneWidget);
      for (final chip in ['الكل', 'برسيم', 'شعير', 'تبن']) {
        expect(find.widgetWithText(JChip, chip), findsOneWidget);
      }
      expect(find.text('مطلوب 5 طن برسيم'), findsOneWidget);
      expect(find.text('3 ردود'), findsOneWidget);
      expect(find.textContaining('\u2068الرياض\u2069 · قبل 5 ساعات · \u2068منصور\u2069'), findsOneWidget);
      // D-4: no first name → «عميل جزلة».
      await t.scrollUntilVisible(find.textContaining('عميل جزلة'), 200, scrollable: _list);
      expect(find.textContaining('عميل جزلة'), findsOneWidget);
      expect(find.text('انشر طلب شراء'), findsOneWidget);
      // A guest sees «أرسل عرضك» on every card.
      expect(find.text('أرسل عرضك'), findsNWidgets(find.byType(FeedBuyRequestCard).evaluate().length));
      await t.scrollUntilVisible(find.text('مطلوب 500 كجم ذرة'), 200, scrollable: _list);
    });

    testWidgets('P4M-6: budget, needed-by and notes on the card, only when set', (t) async {
      await pumpRequests(t, const BuyRequestsScreen(), RequestsFake());
      final alfalfa = find.ancestor(of: find.text('مطلوب 5 طن برسيم'), matching: find.byType(FeedBuyRequestCard));
      Finder inCard(String text) => find.descendant(of: alfalfa, matching: find.text(text));
      expect(inCard('الميزانية للوحدة: 1,850.00 ر.س / طن'), findsOneWidget);
      expect(inCard('موعد الحاجة: 5 يناير'), findsOneWidget);
      expect(inCard('برسيم حجازي نظيف، الاستلام من المزرعة'), findsOneWidget);
      expect(t.widget<Text>(inCard('برسيم حجازي نظيف، الاستلام من المزرعة')).maxLines, 2);
      // The barley request has neither budget, date nor notes.
      final barley = find.ancestor(of: find.textContaining('شعير'), matching: find.byType(FeedBuyRequestCard));
      expect(find.descendant(of: barley.first, matching: find.textContaining('الميزانية')), findsNothing);
      expect(find.descendant(of: barley.first, matching: find.textContaining('موعد الحاجة')), findsNothing);
    });

    testWidgets('English (P4M-9, P4M-10): "Wanted: 5 tons of alfalfa"; Arabic city and name are isolated', (t) async {
      await pumpRequests(t, const BuyRequestsScreen(), RequestsFake(), locale: 'en');
      expect(find.text('Wanted: 5 tons of alfalfa'), findsOneWidget);
      expect(find.textContaining('\u2068الرياض\u2069 · 5 hours ago · \u2068منصور\u2069'), findsOneWidget);
      expect(find.text('Budget per unit: 1,850.00 SAR / ton'), findsOneWidget);
      expect(find.text('Needed by: 5 January'), findsOneWidget);
    });

    testWidgets('a type chip re-reads the board with that type', (t) async {
      await pumpRequests(t, const BuyRequestsScreen(), RequestsFake());
      await t.tap(find.widgetWithText(JChip, 'شعير'));
      await t.pumpAndSettle();
      expect(find.byType(FeedBuyRequestCard), findsOneWidget);
      expect(find.textContaining('شعير', findRichText: true), findsWidgets);
      expect(find.text('مطلوب 5 طن برسيم'), findsNothing);
    });

    testWidgets('loading: the chips bar and 3 skeleton cards, one border each (F-10)', (t) async {
      await t.pumpScreen(
        const BuyRequestsScreen(),
        overrides: [feedRepositoryProvider.overrideWithValue(MockFeedRepository())],
      );
      expect(find.byType(FeedCardSkeleton), findsNWidgets(3));
      expect(find.byType(JSkeletonRow), findsNWidgets(3));
      // The skeleton draws its own card; no bordered box wraps it.
      final wrapped = find.ancestor(
        of: find.byType(FeedCardSkeleton),
        matching: find.byWidgetPredicate(
          (w) => w is Container && w.decoration is BoxDecoration && (w.decoration! as BoxDecoration).border != null,
        ),
      );
      expect(wrapped, findsNothing);
      await t.pump(const Duration(seconds: 1));
    });

    testWidgets('empty: the buy-requests panel, its action opens the form', (t) async {
      await pumpRequests(t, const BuyRequestsScreen(), RequestsFake(empty: true));
      expect(find.text('لا توجد طلبات شراء'), findsOneWidget);
      expect(find.byType(JChip), findsNothing);
      await t.tap(find.text('نشر طلب شراء'));
      await t.pumpAndSettle();
      expect(find.text('route:/feed/requests/new'), findsOneWidget);
    });

    testWidgets('error, then «إعادة المحاولة» reads again', (t) async {
      final repo = RequestsFake(fail: const ApiError(code: 'INTERNAL'));
      await pumpRequests(t, const BuyRequestsScreen(), repo);
      expect(find.text('تعذّر تحميل الطلبات'), findsOneWidget);
      repo.fail = null;
      await t.tap(find.text('إعادة المحاولة'));
      await t.pumpAndSettle();
      expect(find.byType(FeedBuyRequestCard), findsWidgets);
    });

    testWidgets('offline: the offline panel', (t) async {
      await pumpRequests(t, const BuyRequestsScreen(), RequestsFake(fail: const ApiError(code: ApiError.network)));
      expect(find.byWidgetPredicate((w) => w is JEmptyState && w.kind == JEmptyStateKind.offline), findsOneWidget);
    });

    testWidgets('a guest who taps «أرسل عرضك» goes to sign-in', (t) async {
      await pumpRequests(t, const BuyRequestsScreen(), RequestsFake());
      await t.tap(find.text('أرسل عرضك').first);
      await t.pumpAndSettle();
      expect(find.text('route:/login'), findsOneWidget);
    });

    testWidgets('a signed-in non-seller goes to the seller application', (t) async {
      await pumpRequests(
        t,
        const BuyRequestsScreen(),
        RequestsFake(sellerStatus: FeedSellerStatus.none),
        signedIn: true,
      );
      await t.tap(find.text('أرسل عرضك').first);
      await t.pumpAndSettle();
      expect(find.text('route:/feed/seller-apply'), findsOneWidget);
    });

    testWidgets('a seller responds: chat opens on the request and the count re-reads; no button on my own', (
      t,
    ) async {
      final calls = FeedCalls();
      await pumpRequests(t, const BuyRequestsScreen(), RequestsFake(), signedIn: true, calls: calls);
      // r-corn-mine (the oldest) is the user's own open request: no «أرسل عرضك» on it.
      final corn = find.ancestor(of: find.text('مطلوب 500 كجم ذرة'), matching: find.byType(FeedBuyRequestCard));
      await t.scrollUntilVisible(corn, 200, scrollable: _list);
      expect(find.descendant(of: corn, matching: find.text('أرسل عرضك')), findsNothing);
      await t.drag(_list, const Offset(0, 2000));
      await t.pumpAndSettle();
      await t.tap(find.descendant(of: find.byType(FeedBuyRequestCard).first, matching: find.text('أرسل عرضك')));
      await t.pumpAndSettle();
      expect(calls.chats, isEmpty);
      expect(find.textContaining('route:${Routes.chats}/'), findsOneWidget);
      await t.binding.handlePopRoute();
      await t.pumpAndSettle();
      expect(find.text('4 ردود'), findsOneWidget);
    });

    testWidgets("P4M-4: «إبلاغ عن الطلب» reports others' requests; none on my own", (t) async {
      final calls = FeedCalls();
      await pumpRequests(t, const BuyRequestsScreen(), RequestsFake(), signedIn: true, calls: calls);
      await t.tap(find.descendant(of: find.byType(FeedBuyRequestCard).first, matching: find.text('إبلاغ عن الطلب')));
      await t.pumpAndSettle();
      expect(calls.reports, ['buy_request:b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01']);
      final corn = find.ancestor(of: find.text('مطلوب 500 كجم ذرة'), matching: find.byType(FeedBuyRequestCard));
      await t.scrollUntilVisible(corn, 200, scrollable: _list);
      expect(find.descendant(of: corn, matching: find.text('إبلاغ عن الطلب')), findsNothing);
    });

    testWidgets('a closed request: a toast, and it leaves the board', (t) async {
      final repo = RequestsFake()..respondError = const ApiError(code: 'FEED_BUY_REQUEST_CLOSED');
      await pumpRequests(t, const BuyRequestsScreen(), repo, signedIn: true, calls: FeedCalls());
      expect(find.text('مطلوب 5 طن برسيم'), findsOneWidget);
      // Closed on the server since the board was read.
      repo.closed.add('b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01');
      await t.tap(find.text('أرسل عرضك').first);
      await t.pump();
      await t.pump();
      expect(find.text('انتهى هذا الطلب ولم يعد يقبل عروضًا.'), findsOneWidget);
      await t.pumpAndSettle();
      expect(find.text('مطلوب 5 طن برسيم'), findsNothing);
      expect(find.byType(FeedBuyRequestCard), findsWidgets);
    });

    testWidgets('a banned seller (moderation §5.1): no «أرسل عرضك» and no «انشر طلب شراء»', (t) async {
      await pumpRequests(
        t,
        const BuyRequestsScreen(),
        RequestsFake(sellerStatus: FeedSellerStatus.banned),
        signedIn: true,
        calls: FeedCalls(),
      );
      expect(find.byType(FeedBuyRequestCard), findsWidgets);
      expect(find.text('أرسل عرضك'), findsNothing);
      expect(find.text('انشر طلب شراء'), findsNothing);
      // R3-3: one notice says why.
      expect(
        find.text('حسابك موقوف في سوق الأعلاف. يمكنك الاطلاع على إعلاناتك وأسباب الحذف، وإيقافها أو حذفها فقط.'),
        findsOneWidget,
      );
    });

    testWidgets('a banned user on an empty board: the panel without «نشر طلب شراء»', (t) async {
      await pumpRequests(
        t,
        const BuyRequestsScreen(),
        RequestsFake(sellerStatus: FeedSellerStatus.banned, empty: true),
        signedIn: true,
      );
      expect(find.text('لا توجد طلبات شراء'), findsOneWidget);
      expect(find.text('نشر طلب شراء'), findsNothing);
    });

    testWidgets('a double tap on «أرسل عرضك» responds once and opens one chat; the button spins meanwhile', (
      t,
    ) async {
      final calls = FeedCalls();
      final repo = RequestsFake()..respondGate = Completer<void>();
      await pumpRequests(t, const BuyRequestsScreen(), repo, signedIn: true, calls: calls);
      final send = find.descendant(of: find.byType(FeedBuyRequestCard).first, matching: find.text('أرسل عرضك'));
      await t.tap(send);
      await t.tap(send);
      await t.pump();
      expect(
        t.widget<JButton>(find.ancestor(of: send, matching: find.byType(JButton))).loading,
        isTrue,
      );
      await t.tap(send, warnIfMissed: false);
      repo.respondGate!.complete();
      await t.pumpAndSettle();
      expect(repo.responds, 1);
      expect(calls.chats, isEmpty);
      expect(find.textContaining('route:${Routes.chats}/'), findsOneWidget);
    });

    for (final locale in ['ar', 'en']) {
      testWidgets('320×568 at text scale 1.3 ($locale)', (t) async {
        await _smallScreen(t, () => pumpRequests(t, const BuyRequestsScreen(), RequestsFake(), locale: locale));
      });
    }
  });

  group('form', () {
    Future<void> fill(WidgetTester t, {String quantity = '5', String unit = 'طن', String? budget}) async {
      // The form is a lazy list: bring each field in before using it.
      Future<void> at(Finder f) async {
        await t.scrollUntilVisible(f, 100, scrollable: _list);
        await t.pumpAndSettle();
      }

      await t.tap(find.widgetWithText(JChip, 'برسيم'));
      await t.enterText(find.widgetWithText(JTextField, 'الكمية المطلوبة'), quantity);
      await at(find.widgetWithText(JChip, unit));
      await t.tap(find.widgetWithText(JChip, unit));
      await t.pumpAndSettle();
      if (budget != null) {
        final field = find.widgetWithText(JTextField, 'الميزانية للوحدة (اختياري)');
        await at(field);
        await t.enterText(field, budget);
      }
      await at(find.text('موعد الحاجة (اختياري)'));
      await t.tap(find.widgetWithText(JChip, 'الرياض'));
      await t.pumpAndSettle();
    }

    JButton submit(WidgetTester t) => t.widget<JButton>(find.widgetWithText(JButton, 'نشر الطلب'));

    testWidgets('default: heading, chips, fields and a disabled «نشر الطلب»', (t) async {
      await pumpRequests(t, const BuyRequestFormScreen(), RequestsFake(), signedIn: true);
      expect(find.text('طلب شراء جديد'), findsOneWidget);
      expect(find.text('اطلب العلف الذي تحتاجه'), findsOneWidget);
      expect(find.text('الكمية المطلوبة'), findsOneWidget);
      expect(submit(t).onPressed, isNull);
    });

    testWidgets('filled → posted: the draft in halalas, a toast, back to the board', (t) async {
      final repo = RequestsFake();
      await pumpRequests(t, const BuyRequestFormScreen(), repo, signedIn: true, pushed: true);
      await fill(t, budget: '1850.00');
      expect(submit(t).onPressed, isNotNull);
      await t.tap(find.text('نشر الطلب'));
      for (var i = 0; i < 5; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
      expect(find.text('تم نشر طلبك'), findsOneWidget);
      await t.pumpAndSettle();
      expect(find.text('root'), findsOneWidget);
      final (d, key) = repo.drafts.single;
      expect(key, isNotEmpty);
      expect(d.quantity, 5);
      expect(d.unit, FeedUnit.ton);
      expect(d.unitWeightKg, isNull);
      expect(d.budgetHalalasPerUnit, 185000);
      expect(d.city, 'الرياض');
      expect(d.typeId, MockFeedRepository.seededTypes.first.id);
    });

    testWidgets('Arabic-Indic digits: quantity, weight and budget are read', (t) async {
      final repo = RequestsFake();
      await pumpRequests(t, const BuyRequestFormScreen(), repo, signedIn: true);
      await fill(t, quantity: '٥', unit: 'بالة', budget: '١٢٠٠٫٥٠');
      final weight = find.widgetWithText(JTextField, 'وزن الوحدة بالكجم (اختياري)');
      await t.scrollUntilVisible(weight, -100, scrollable: _list);
      await t.enterText(weight, '٢٠');
      await t.pumpAndSettle();
      await t.tap(find.text('نشر الطلب'));
      await t.pumpAndSettle();
      final (d, _) = repo.drafts.single;
      expect(d.quantity, 5);
      expect(d.unitWeightKg, 20);
      expect(d.budgetHalalasPerUnit, 120050);
    });

    testWidgets('a quantity over the range stays refused with Arabic digits', (t) async {
      final repo = RequestsFake();
      await pumpRequests(t, const BuyRequestFormScreen(), repo, signedIn: true);
      await fill(t, quantity: '٢٠٠٠٠٠٠');
      await t.tap(find.text('نشر الطلب'));
      await t.pumpAndSettle();
      expect(repo.drafts, isEmpty);
    });

    testWidgets('«مدينة أخرى»: free text, 2–50 characters after trim', (t) async {
      final repo = RequestsFake();
      await pumpRequests(t, const BuyRequestFormScreen(), repo, signedIn: true);
      await fill(t);
      await t.tap(find.widgetWithText(JChip, 'مدينة أخرى'));
      await t.pumpAndSettle();
      final city = find.widgetWithText(JTextField, 'اسم المدينة');
      await t.scrollUntilVisible(city, 100, scrollable: _list);
      await t.enterText(city, ' م ');
      await t.pumpAndSettle();
      await t.tap(find.text('نشر الطلب'));
      await t.pumpAndSettle();
      expect(find.text('أدخل اسم مدينة من 2 إلى 50 حرفًا'), findsOneWidget);
      expect(repo.drafts, isEmpty);
      await t.enterText(city, ' المجمعة ');
      await t.pumpAndSettle();
      await t.tap(find.text('نشر الطلب'));
      await t.pumpAndSettle();
      expect(repo.drafts.single.$1.city, 'المجمعة');
    });

    testWidgets('posting: back is blocked until the answer', (t) async {
      final repo = RequestsFake()..createGate = Completer<void>();
      await pumpRequests(t, const BuyRequestFormScreen(), repo, signedIn: true);
      await fill(t);
      await t.tap(find.text('نشر الطلب'));
      await t.pump();
      expect(find.byWidgetPredicate((w) => w is PopScope && !w.canPop), findsOneWidget);
      repo.createGate!.complete();
      await t.pumpAndSettle();
      expect(find.byWidgetPredicate((w) => w is PopScope && !w.canPop), findsNothing);
    });

    testWidgets('a bale asks for the optional weight', (t) async {
      await pumpRequests(t, const BuyRequestFormScreen(), RequestsFake(), signedIn: true);
      expect(find.text('وزن الوحدة بالكجم (اختياري)'), findsNothing);
      await t.tap(find.widgetWithText(JChip, 'بالة'));
      await t.pumpAndSettle();
      expect(find.text('وزن الوحدة بالكجم (اختياري)'), findsOneWidget);
      // P4M-13: the seller's per-kg hint is not buyer copy.
      expect(find.text('نحسب منه سعر الكيلو للمشتري'), findsNothing);
    });

    testWidgets('error: a cleared quantity says it is required', (t) async {
      await pumpRequests(t, const BuyRequestFormScreen(), RequestsFake(), signedIn: true);
      await t.enterText(find.byType(TextField).at(0), '5');
      await t.enterText(find.byType(TextField).at(0), '');
      await t.pumpAndSettle();
      expect(find.text('الكمية مطلوبة'), findsOneWidget);
      expect(submit(t).onPressed, isNull);
    });

    testWidgets('a bad budget stops the submit', (t) async {
      final repo = RequestsFake();
      await pumpRequests(t, const BuyRequestFormScreen(), repo, signedIn: true);
      await fill(t, budget: '1.234');
      await t.tap(find.text('نشر الطلب'));
      await t.pumpAndSettle();
      expect(repo.drafts, isEmpty);
      expect(find.text('أدخل مبلغًا صحيحًا'), findsOneWidget);
    });

    testWidgets('the limit: a toast with the max; a retry keeps the same key', (t) async {
      final repo = RequestsFake()..createError = const ApiError(code: 'FEED_BUY_REQUEST_LIMIT', details: {'max': 10});
      await pumpRequests(t, const BuyRequestFormScreen(), repo, signedIn: true);
      await fill(t);
      await t.tap(find.text('نشر الطلب'));
      await t.pump();
      await t.pump();
      expect(find.text('وصلت للحد الأقصى من طلبات الشراء المفتوحة (10)'), findsOneWidget);
      await t.pumpAndSettle();
      // The toast's overlay sits over the button: press it directly.
      submit(t).onPressed!();
      await t.pumpAndSettle();
      // Two posts, one key.
      expect(repo.drafts, hasLength(2));
      expect(repo.drafts.map((d) => d.$2).toSet(), hasLength(1));
    });

    testWidgets('banned: the denied panel, «تواصل مع الدعم» opens support, no form', (t) async {
      await pumpRequests(
        t,
        const BuyRequestFormScreen(),
        RequestsFake(sellerStatus: FeedSellerStatus.banned),
        signedIn: true,
      );
      expect(find.text('النشر موقوف مؤقتًا'), findsOneWidget);
      expect(find.text('نشر الطلب'), findsNothing);
      await t.tap(find.text('تواصل مع الدعم'));
      await t.pumpAndSettle();
      expect(find.text('route:/support'), findsOneWidget);
    });

    testWidgets('FEED_BANNED on submit turns the form into the denied panel', (t) async {
      final repo = RequestsFake()..createError = const ApiError(code: 'FEED_BANNED');
      await pumpRequests(t, const BuyRequestFormScreen(), repo, signedIn: true);
      await fill(t);
      await t.tap(find.text('نشر الطلب'));
      await t.pumpAndSettle();
      expect(find.text('النشر موقوف مؤقتًا'), findsOneWidget);
    });

    for (final locale in ['ar', 'en']) {
      testWidgets('320×568 at text scale 1.3 ($locale)', (t) async {
        await _smallScreen(
          t,
          () => pumpRequests(t, const BuyRequestFormScreen(), RequestsFake(), signedIn: true, locale: locale),
        );
      });
    }
  });

  group('listing detail', () {
    testWidgets('guest: gallery, price, details, seller, map; chat sends to sign-in, no call', (t) async {
      await pumpRequests(t, const ListingDetailScreen(id: mineListingId), RequestsFake());
      expect(find.text('تفاصيل الإعلان'), findsOneWidget);
      expect(find.text('برسيم حجازي درجة أولى'), findsOneWidget);
      expect(find.text('متوفر'), findsOneWidget);
      expect(find.text('38.00 ر.س'), findsOneWidget);
      // F-4: no «السعر حسب البائع» (Figma 131-51080).
      expect(find.text('لكل بالة 20 كجم · 1.90 ر.س للكجم'), findsOneWidget);
      expect(find.text('120 بالة'), findsOneWidget);
      expect(find.text('داخل الخرج والرياض'), findsOneWidget);
      // F-8: label at the start (right), value at the end edge (left: screen 16 + box 16).
      for (final value in ['120 بالة', 'داخل الخرج والرياض']) {
        expect(t.getTopLeft(find.text(value)).dx, moreOrLessEquals(32, epsilon: 1));
      }
      await t.scrollUntilVisible(find.text('الموقع: \u2068الخرج\u2069'), 200, scrollable: _list);
      expect(find.text('مؤسسة الواحة للأعلاف'), findsOneWidget);
      expect(find.text('بائع معتمد'), findsOneWidget);
      // F-5: one letter from «الواحة» without «ال»; F-3: «عضو منذ … · الخرج» stays on one line.
      expect(find.text('و'), findsOneWidget);
      final since = t.widget<Text>(find.textContaining('عضو منذ'));
      expect((since.maxLines, since.overflow), (1, TextOverflow.ellipsis));
      expect(find.byType(MapPicker), findsOneWidget);
      expect(find.text('الموقع: \u2068الخرج\u2069'), findsOneWidget);
      expect(find.text('اتصال'), findsNothing);
      await t.tap(find.text('ابدأ محادثة'));
      await t.pumpAndSettle();
      expect(find.text('route:/login'), findsOneWidget);
    });

    testWidgets('listing location with `near`: whole km (F-1), the city isolated (F-6)', (t) async {
      // Riyadh to Al Kharj, about 77 km.
      await pumpRequests(
        t,
        const ListingDetailScreen(id: mineListingId),
        RequestsFake(),
        near: const {'lat': 24.7136, 'lng': 46.6753, 'line': 'حي العليا', 'covered': true},
      );
      final location = find.textContaining('الموقع: \u2068الخرج\u2069، يبعد ');
      await t.scrollUntilVisible(location, 200, scrollable: _list);
      expect(t.widget<Text>(location).data, matches(RegExp(r'يبعد \d+ كم عن موقعك$')));
    });

    testWidgets('F-17: five photos scroll sideways as fixed 80×64 thumbnails', (t) async {
      final repo = RequestsFake();
      final created = await t.runAsync(
        () => repo.createListing(
          FeedListingDraft(
            typeId: MockFeedRepository.seededTypes.first.id,
            title: 'برسيم بخمس صور',
            quantity: 10,
            unit: FeedUnit.bale,
            unitWeightKg: 20,
            priceHalalasPerUnit: 3800,
            city: 'الخرج',
            location: const GeoPoint(24.1556, 47.3346),
            imageMediaIds: [for (var i = 0; i < 5; i++) 'img-$i'],
          ),
          idempotencyKey: 'k-thumbs',
        ),
      );
      await pumpRequests(t, ListingDetailScreen(id: created!.listing.id), repo);
      final strip = find.byWidgetPredicate((w) => w is ListView && w.scrollDirection == Axis.horizontal);
      expect(strip, findsOneWidget);
      final thumbs = find.descendant(of: strip, matching: find.byType(GestureDetector));
      expect(t.getSize(thumbs.first), const Size(80, 64));
      expect(t.getSize(strip).height, 64);
    });

    testWidgets("signed in on another seller's listing: chat opens feed_listing, call dials the phone", (t) async {
      final calls = FeedCalls();
      await pumpRequests(t, const ListingDetailScreen(id: hailListingId), RequestsFake(), signedIn: true, calls: calls);
      await t.tap(find.text('ابدأ محادثة'));
      await t.pumpAndSettle();
      expect(calls.chats, ['feed_listing:$hailListingId']);
      await t.tap(find.text('اتصال'));
      await t.pumpAndSettle();
      expect(calls.launched, [Uri(scheme: 'tel', path: '+966551112233')]);
      await t.scrollUntilVisible(find.text('إبلاغ عن الإعلان'), 300, scrollable: _list);
      await t.tap(find.text('إبلاغ عن الإعلان'));
      await t.pumpAndSettle();
      expect(calls.reports, ['listing:$hailListingId']);
    });

    testWidgets('blocked: the danger notice and «إلغاء الحظر», which unblocks and re-reads', (t) async {
      final calls = FeedCalls();
      final repo = RequestsFake(blocked: true);
      await pumpRequests(t, const ListingDetailScreen(id: hailListingId), repo, signedIn: true, calls: calls);
      expect(find.text('قمت بحظر هذا البائع، ولا يمكنك مراسلته.'), findsOneWidget);
      expect(find.text('ابدأ محادثة'), findsNothing);
      expect(find.text('اتصال'), findsNothing);
      repo.blocked = false;
      await t.tap(find.text('إلغاء الحظر'));
      await t.pumpAndSettle();
      expect(calls.unblocks, ['s-hail']);
      expect(find.text('ابدأ محادثة'), findsOneWidget);
    });

    testWidgets('my own listing: owner bar with «تعديل», no chat, no report', (t) async {
      await pumpRequests(
        t,
        const ListingDetailScreen(id: mineListingId),
        RequestsFake(),
        signedIn: true,
        calls: FeedCalls(),
      );
      expect(find.text('هذا إعلانك'), findsOneWidget);
      expect(find.text('ابدأ محادثة'), findsNothing);
      expect(find.text('إبلاغ عن الإعلان'), findsNothing);
      await t.tap(find.text('تعديل'));
      await t.pumpAndSettle();
      expect(find.text('route:/feed/listings/$mineListingId/edit'), findsOneWidget);
    });

    testWidgets('removed (404 reason removed): the admin copy (P4M-12), browse goes to the feed', (t) async {
      await pumpRequests(t, const ListingDetailScreen(id: 'l-removed-mine'), RequestsFake());
      expect(find.text('الإعلان لم يعد متاحًا'), findsOneWidget);
      expect(find.text('أزالته الإدارة لمخالفته شروط سوق الأعلاف.'), findsOneWidget);
      expect(find.textContaining('حذفه البائع'), findsNothing);
      expect(find.text('إعادة المحاولة'), findsNothing);
      await t.tap(find.text('تصفّح الإعلانات'));
      await t.pumpAndSettle();
      expect(find.text('route:/services/feed'), findsOneWidget);
    });

    testWidgets('paused (404 reason paused): «الإعلان غير متاح»', (t) async {
      await pumpRequests(t, const ListingDetailScreen(id: 'l-concentrate-mine'), RequestsFake());
      expect(find.text('الإعلان غير متاح'), findsOneWidget);
    });

    testWidgets('seller banned (404 reason seller_banned): the «محظور» copy, not the removed one', (t) async {
      final repo = RequestsFake(
        fail: const ApiError(code: FeedNotFoundReason.listingNotFound, details: {'reason': 'seller_banned'}),
      );
      await pumpRequests(t, const ListingDetailScreen(id: hailListingId), repo);
      expect(find.text('هذا البائع محظور'), findsOneWidget);
      expect(find.text('الإعلان لم يعد متاحًا'), findsNothing);
      expect(find.text('إعادة المحاولة'), findsNothing);
      expect(find.text('تصفّح الإعلانات'), findsOneWidget);
    });

    testWidgets('removed in English: "Removed by Jazlah …"', (t) async {
      await pumpRequests(t, const ListingDetailScreen(id: 'l-removed-mine'), RequestsFake(), locale: 'en');
      expect(find.text('Removed by Jazlah for breaking the marketplace rules.'), findsOneWidget);
    });

    testWidgets('deleted (404 reason deleted): the seller-deleted copy', (t) async {
      final repo = RequestsFake(
        fail: const ApiError(code: FeedNotFoundReason.listingNotFound, details: {'reason': 'deleted'}),
      );
      await pumpRequests(t, const ListingDetailScreen(id: hailListingId), repo);
      expect(find.text('حذفه البائع أو انتهت مدته. تصفّح إعلانات مشابهة.'), findsOneWidget);
    });

    testWidgets('an unknown id (reason null): the neutral panel, not an error, no blame', (t) async {
      await pumpRequests(t, const ListingDetailScreen(id: 'nope'), RequestsFake());
      expect(find.text('الإعلان لم يعد متاحًا'), findsOneWidget);
      expect(find.text('تصفّح إعلانات مشابهة.'), findsOneWidget);
      expect(find.textContaining('حذفه البائع'), findsNothing);
      expect(find.textContaining('الإدارة'), findsNothing);
    });

    testWidgets('error, then retry', (t) async {
      final repo = RequestsFake(fail: const ApiError(code: 'INTERNAL'));
      await pumpRequests(t, const ListingDetailScreen(id: mineListingId), repo);
      expect(find.text('تعذّر تحميل الإعلان'), findsOneWidget);
      repo.fail = null;
      await t.tap(find.text('إعادة المحاولة'));
      await t.pumpAndSettle();
      expect(find.text('برسيم حجازي درجة أولى'), findsOneWidget);
    });

    testWidgets('loading: the gallery block and 4 skeleton rows, no bar', (t) async {
      await t.pumpScreen(
        const ListingDetailScreen(id: mineListingId),
        overrides: [feedRepositoryProvider.overrideWithValue(MockFeedRepository())],
      );
      expect(find.byType(JSkeletonRow), findsNWidgets(4));
      expect(find.text('ابدأ محادثة'), findsNothing);
      await t.pump(const Duration(seconds: 1));
    });

    for (final locale in ['ar', 'en']) {
      testWidgets('320×568 at text scale 1.3 ($locale)', (t) async {
        await _smallScreen(
          t,
          () => pumpRequests(
            t,
            const ListingDetailScreen(id: hailListingId),
            RequestsFake(),
            signedIn: true,
            locale: locale,
          ),
        );
      });
    }
  });
}
