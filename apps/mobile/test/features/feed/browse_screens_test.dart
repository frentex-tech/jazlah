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
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/feed/data/feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/browse/feed_filter_sheet.dart';
import 'package:jazlah/features/feed/presentation/browse/feed_home_screen.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/feed_widgets.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_card.dart';

import '../../helpers/pump_screen.dart';

/// The contract's seed at a fixed time; [fail] fails the lists, [failCount] only the sheet's count (limit 1).
class FeedFake extends MockFeedRepository {
  FeedFake({
    this.fail,
    this.failCount = false,
    this.empty = false,
    this.countDelay,
    super.sellerStatus,
    super.delay = Duration.zero,
  }) : super(now: () => DateTime.utc(2026, 12, 25, 9));

  ApiError? fail;
  bool failCount;
  bool empty;

  /// Holds only the sheet's count (limit 1), so the sheet shows loaded chips and a spinner.
  Duration? countDelay;
  int listingReads = 0;

  @override
  Future<FeedPage<FeedListing>> listings(FeedListingFilters filters, {String? cursor, int limit = 20}) async {
    if (limit != 1) listingReads++;
    if (limit == 1 && countDelay != null) await Future<void>.delayed(countDelay!);
    if (fail != null || failCount && limit == 1) {
      await Future<void>.delayed(Duration.zero);
      throw fail ?? const ApiError(code: ApiError.network);
    }
    if (empty) return const FeedPage([], null, totalCount: 0);
    return super.listings(filters, cursor: cursor, limit: limit);
  }
}

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

/// A chosen location in Riyadh, so cards show «12 كم».
const Map<String, Object> feedNear = {'lat': 24.7136, 'lng': 46.6753, 'line': 'حي العليا', 'covered': true};

Future<void> pumpFeedHome(
  WidgetTester t,
  FeedFake repo, {
  bool signedIn = false,
  String locale = 'ar',
  Map<String, Object>? near,
}) async {
  await t.pumpScreen(
    const FeedHomeScreen(),
    flags: const {Feature.feed, Feature.chat},
    prefs: {'locale': locale, 'onboardingSeen': true, if (near != null) 'location.selected': jsonEncode(near)},
    overrides: [
      feedRepositoryProvider.overrideWithValue(repo),
      if (signedIn) sessionProvider.overrideWith(_SignedIn.new),
    ],
    routes: [GoRoute(path: Routes.phone, builder: (_, s) => Text('login:${s.uri.queryParameters['from']}'))],
  );
  await t.pumpAndSettle();
}

void main() {
  const listingId = '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21';

  testWidgets('default: chips from the types, 3 nearby cards, the board preview and «انشر إعلانك»', (t) async {
    await pumpFeedHome(t, FeedFake());
    expect(find.text('سوق الأعلاف'), findsOneWidget);
    for (final chip in ['الكل', 'برسيم', 'شعير', 'علف مركز', 'تبن', 'ذرة']) {
      expect(find.widgetWithText(JChip, chip), findsOneWidget);
    }
    expect(find.text('إعلانات قريبة منك'), findsOneWidget);
    expect(find.byType(FeedListingCard), findsNWidgets(3));
    expect(find.text('برسيم حجازي درجة أولى'), findsOneWidget);
    expect(find.text('38.00 ر.س / بالة 20 كجم'), findsOneWidget);
    // No `near`: no distance, the city alone.
    expect(find.text('الخرج'), findsWidgets);
    await t.scrollUntilVisible(find.text('انشر إعلانك'), 300, scrollable: find.byType(Scrollable).first);
    expect(find.text('طلبات شراء'), findsOneWidget);
    expect(find.byType(FeedBuyRequestCard), findsNWidgets(2));
  });

  testWidgets('loading: the search and chip bars and 4 skeleton cards', (t) async {
    await t.pumpScreen(
      const FeedHomeScreen(),
      overrides: [feedRepositoryProvider.overrideWithValue(FeedFake(delay: const Duration(seconds: 1)))],
    );
    expect(find.byType(FeedCardSkeleton), findsNWidgets(4));
    expect(find.byType(JSearchBar), findsNothing);
    await t.pumpAndSettle(const Duration(seconds: 1));
    expect(find.byType(FeedListingCard), findsNWidgets(3));
  });

  testWidgets('empty: the grains panel; «نشر طلب شراء» sends a guest to sign-in', (t) async {
    await pumpFeedHome(t, FeedFake(empty: true));
    expect(find.text('لا توجد إعلانات قريبة'), findsOneWidget);
    expect(find.byType(JSearchBar), findsNothing);
    await t.tap(find.text('نشر طلب شراء'));
    await t.pumpAndSettle();
    expect(find.text('login:${Routes.feedRequestNew}'), findsOneWidget);
  });

  testWidgets('error: the error panel, and retry reads again', (t) async {
    final repo = FeedFake(fail: const ApiError(code: 'INTERNAL'));
    await pumpFeedHome(t, repo);
    expect(find.text('تعذّر تحميل الإعلانات'), findsOneWidget);
    repo.fail = null;
    await t.tap(find.text('إعادة المحاولة'));
    await t.pumpAndSettle();
    expect(find.byType(FeedListingCard), findsNWidgets(3));
  });

  testWidgets('offline: the no-internet panel', (t) async {
    await pumpFeedHome(t, FeedFake(fail: const ApiError(code: ApiError.network)));
    expect(find.text('لا يوجد اتصال بالإنترنت'), findsOneWidget);
    expect(find.text('إعادة المحاولة'), findsOneWidget);
  });

  testWidgets('filtered: a type chip shows the paged list with its title, no board and no CTA', (t) async {
    final repo = FeedFake();
    await pumpFeedHome(t, repo);
    final reads = repo.listingReads;
    await t.tap(find.widgetWithText(JChip, 'برسيم'));
    await t.pumpAndSettle();
    expect(repo.listingReads, greaterThan(reads));
    // F-15: «إعلانات البرسيم» with «الكل» (Figma 131-48791).
    expect(find.text('إعلانات البرسيم'), findsOneWidget);
    expect(find.widgetWithText(JSectionHeader, 'الكل'), findsOneWidget);
    expect(find.byType(FeedListingCard), findsOneWidget);
    expect(find.text('طلبات شراء'), findsNothing);
    expect(find.text('انشر إعلانك'), findsNothing);
    // «الكل» again: back to the home sections.
    await t.tap(find.widgetWithText(JChip, 'الكل'));
    await t.pumpAndSettle();
    expect(find.text('إعلانات قريبة منك'), findsOneWidget);
  });

  testWidgets('filtered header: «إعلانات البرسيم في الخرج»; its «الكل» widens to every listing', (t) async {
    await pumpFeedHome(t, FeedFake());
    await t.tap(find.widgetWithText(JChip, 'برسيم'));
    await t.pumpAndSettle();
    await t.tap(find.bySemanticsLabel('تصفية').last);
    await t.pumpAndSettle();
    await t.tap(find.descendant(of: find.byType(FeedFilterSheet), matching: find.text('الخرج')));
    await t.pumpAndSettle();
    await t.tap(find.descendant(of: find.byType(FeedFilterSheet), matching: find.byType(JButton)).last);
    await t.pumpAndSettle();
    expect(find.text('إعلانات البرسيم في \u2068الخرج\u2069'), findsOneWidget);
    await t.tap(find.descendant(of: find.byType(JSectionHeader), matching: find.text('الكل')));
    await t.pumpAndSettle();
    expect(find.text('شعير أسترالي نظيف'), findsOneWidget);
    expect(find.text('إعلانات قريبة منك'), findsOneWidget);
    expect(find.widgetWithText(JSectionHeader, 'الكل'), findsNothing);
    expect(find.text('طلبات شراء'), findsNothing);
  });

  testWidgets('filtered header in English: "Alfalfa listings"', (t) async {
    await pumpFeedHome(t, FeedFake(), locale: 'en');
    await t.tap(find.widgetWithText(JChip, 'Alfalfa'));
    await t.pumpAndSettle();
    expect(find.text('Alfalfa listings'), findsOneWidget);
  });

  testWidgets('a search with no match: «لا توجد نتائج», «مسح التصفية» clears it', (t) async {
    await pumpFeedHome(t, FeedFake());
    await t.enterText(find.byType(TextField), 'قمح أحمر');
    await t.testTextInput.receiveAction(TextInputAction.search);
    await t.pumpAndSettle();
    expect(find.text('لا توجد نتائج'), findsOneWidget);
    await t.tap(find.text('مسح التصفية'));
    await t.pumpAndSettle();
    expect(find.byType(FeedListingCard), findsNWidgets(3));
  });

  testWidgets('«الكل» on nearby opens the full list', (t) async {
    await pumpFeedHome(t, FeedFake());
    await t.tap(find.text('الكل').last);
    await t.pumpAndSettle();
    expect(find.byType(FeedListingCard), findsNWidgets(3));
    expect(find.text('طلبات شراء'), findsNothing);
  });

  testWidgets('a card opens its listing', (t) async {
    await pumpFeedHome(t, FeedFake());
    await t.tap(find.text('برسيم حجازي درجة أولى'));
    await t.pumpAndSettle();
    expect(find.text('route:${Routes.feedListing(listingId)}'), findsOneWidget);
  });

  testWidgets('«الكل» on buy requests opens the board', (t) async {
    await pumpFeedHome(t, FeedFake());
    await t.scrollUntilVisible(find.text('انشر إعلانك'), 300, scrollable: find.byType(Scrollable).first);
    final header = find.ancestor(of: find.text('طلبات شراء'), matching: find.byType(JSectionHeader));
    await t.tap(find.descendant(of: header, matching: find.text('الكل')));
    await t.pumpAndSettle();
    expect(find.text('route:${Routes.feedRequests}'), findsOneWidget);
  });

  group('«انشر إعلانك»', () {
    Future<void> post(WidgetTester t, FeedFake repo, {bool signedIn = true}) async {
      await pumpFeedHome(t, repo, signedIn: signedIn);
      await t.scrollUntilVisible(find.text('انشر إعلانك'), 300, scrollable: find.byType(Scrollable).first);
      await t.tap(find.text('انشر إعلانك'));
      await t.pumpAndSettle();
    }

    testWidgets('a guest goes to sign-in', (t) async {
      await post(t, FeedFake(), signedIn: false);
      expect(find.text('login:${Routes.feedPost}'), findsOneWidget);
    });

    testWidgets('an approved seller posts', (t) async {
      await post(t, FeedFake());
      expect(find.text('route:${Routes.feedPost}'), findsOneWidget);
    });

    // Banned: no «انشر إعلانك» at all (group 'banned' below).
    for (final s in [FeedSellerStatus.none, FeedSellerStatus.pending]) {
      testWidgets('${s.code} applies first', (t) async {
        await post(t, FeedFake(sellerStatus: s));
        expect(find.text('route:${Routes.feedSellerApply}'), findsOneWidget);
      });
    }
  });

  group('filter sheet', () {
    Future<void> open(WidgetTester t, FeedFake repo) async {
      await pumpFeedHome(t, repo);
      // The round button beside the chips (the search bar's square one opens it too).
      await t.tap(find.bySemanticsLabel('تصفية').last);
      await t.pumpAndSettle();
    }

    Finder inSheet(String text) => find.descendant(of: find.byType(FeedFilterSheet), matching: find.text(text));

    Future<void> tapIn(WidgetTester t, Finder f) async {
      await t.ensureVisible(f);
      await t.pumpAndSettle();
      await t.tap(f);
      await t.pumpAndSettle();
    }

    testWidgets('default: the groups, the live count, no «مسح التصفية»', (t) async {
      await open(t, FeedFake());
      expect(find.text('تصفية الإعلانات'), findsOneWidget);
      for (final s in ['نوع العلف', 'المدينة', 'السعر', 'أقل من 50 ر.س', '50 – 100 ر.س', 'أكثر من 100 ر.س']) {
        expect(inSheet(s), findsOneWidget);
      }
      expect(inSheet('الإعلانات التي توفّر التوصيل فقط'), findsOneWidget);
      expect(inSheet('عرض 3 إعلانات'), findsOneWidget);
      expect(inSheet('مسح التصفية'), findsNothing);
      // F-14: chip groups and the switch row sit at the end edge as drawn.
      final sheet = find.byType(FeedFilterSheet);
      for (final w in t.widgetList<Wrap>(find.descendant(of: sheet, matching: find.byType(Wrap)))) {
        expect(w.alignment, WrapAlignment.end);
      }
      final row = find.ancestor(of: find.byType(JSwitch), matching: find.byType(Align)).first;
      expect(t.widget<Align>(row).alignment, AlignmentDirectional.centerEnd);
    });

    testWidgets('filled: the count follows the choices; applying filters the list', (t) async {
      await open(t, FeedFake());
      await t.tap(inSheet('حائل'));
      await t.pumpAndSettle();
      expect(inSheet('عرض إعلان واحد'), findsOneWidget);
      expect(inSheet('مسح التصفية'), findsOneWidget);
      // F-7: «مسح التصفية» sits by the button, outside the scroll area, and the sheet grows past half the screen.
      final scroll = find.descendant(of: find.byType(FeedFilterSheet), matching: find.byType(SingleChildScrollView));
      expect(find.descendant(of: scroll, matching: find.text('مسح التصفية')), findsNothing);
      expect(t.getSize(scroll).height, greaterThan(844 * 0.5));
      await t.tap(inSheet('عرض إعلان واحد'));
      await t.pumpAndSettle();
      expect(find.byType(FeedFilterSheet), findsNothing);
      expect(find.text('إعلانات في \u2068حائل\u2069'), findsOneWidget);
      expect(find.text('شعير أسترالي نظيف'), findsOneWidget);
    });

    testWidgets('no results: the disabled «لا توجد نتائج»; «مسح التصفية» resets', (t) async {
      await open(t, FeedFake());
      await t.tap(inSheet('جدة'));
      await t.pumpAndSettle();
      final button = find.ancestor(of: inSheet('لا توجد نتائج'), matching: find.byType(JButton));
      expect(t.widget<JButton>(button).onPressed, isNull);
      await tapIn(t, inSheet('مسح التصفية'));
      expect(inSheet('عرض 3 إعلانات'), findsOneWidget);
    });

    testWidgets('price and delivery: a band and the switch narrow the count', (t) async {
      await open(t, FeedFake());
      await t.tap(inSheet('أقل من 50 ر.س'));
      await t.pumpAndSettle();
      expect(inSheet('عرض إعلان واحد'), findsOneWidget);
      await tapIn(t, inSheet('أقل من 50 ر.س'));
      await tapIn(t, find.descendant(of: find.byType(FeedFilterSheet), matching: find.byType(JSwitch)));
      expect(inSheet('عرض إعلانين'), findsOneWidget);
    });

    testWidgets('a count error: the danger notice, and «إعادة المحاولة» counts again', (t) async {
      final repo = FeedFake(failCount: true);
      await open(t, repo);
      expect(inSheet('تعذّر حساب عدد النتائج. تحقق من اتصالك.'), findsOneWidget);
      final sheet = find.byType(FeedFilterSheet);
      expect(find.descendant(of: sheet, matching: find.byType(JNotice)), findsOneWidget);
      // F-7: next to the button, outside the scroll area (Figma 131-49916).
      final scroll = find.descendant(of: sheet, matching: find.byType(SingleChildScrollView));
      expect(find.descendant(of: scroll, matching: find.byType(JNotice)), findsNothing);
      repo.failCount = false;
      await t.tap(inSheet('إعادة المحاولة'));
      await t.pumpAndSettle();
      expect(inSheet('عرض 3 إعلانات'), findsOneWidget);
    });
  });

  for (final locale in ['ar', 'en']) {
    testWidgets('320×568 at text scale 1.3: home and sheet do not overflow ($locale)', (t) async {
      t.platformDispatcher.textScaleFactorTestValue = 1.3;
      addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
      await pumpFeedHome(t, FeedFake(), locale: locale);
      t.view.physicalSize = const Size(320, 568);
      await t.pumpAndSettle();
      expect(t.takeException(), isNull);
      await t.tap(find.byType(JChip).at(1));
      await t.pumpAndSettle();
      await t.tap(find.bySemanticsLabel(locale == 'ar' ? 'تصفية' : 'Filters').last);
      await t.pumpAndSettle();
      final sheet = find.byType(FeedFilterSheet);
      await t.ensureVisible(find.descendant(of: sheet, matching: find.byType(JChip)).at(6));
      await t.pumpAndSettle();
      await t.tap(find.descendant(of: sheet, matching: find.byType(JChip)).at(6));
      await t.pumpAndSettle();
      await t.drag(find.descendant(of: sheet, matching: find.byType(Scrollable)), const Offset(0, -600));
      await t.pumpAndSettle();
      expect(find.descendant(of: sheet, matching: find.byType(JButton)), findsNWidgets(2));
      expect(t.takeException(), isNull);
      await t.tapAt(const Offset(160, 20));
      await t.pumpAndSettle();
      await t.tap(find.byType(JChip).first);
      await t.pumpAndSettle();
      await t.scrollUntilVisible(
        find.text(locale == 'ar' ? 'انشر إعلانك' : 'Post your listing'),
        300,
        scrollable: find.byType(Scrollable).first,
      );
      expect(t.takeException(), isNull);
    });
  }

  group('banned (moderation §5.1)', () {
    testWidgets('no «أرسل عرضك» on the board preview and no «انشر إعلانك»', (t) async {
      await pumpFeedHome(t, FeedFake(sellerStatus: FeedSellerStatus.banned), signedIn: true);
      // R3-3: one notice says why.
      expect(
        find.text('حسابك موقوف في سوق الأعلاف. يمكنك الاطلاع على إعلاناتك وأسباب الحذف، وإيقافها أو حذفها فقط.'),
        findsOneWidget,
      );
      await t.drag(find.byType(Scrollable).first, const Offset(0, -2000));
      await t.pumpAndSettle();
      expect(find.byType(FeedBuyRequestCard), findsNWidgets(2));
      expect(find.text('أرسل عرضك'), findsNothing);
      expect(find.text('انشر إعلانك'), findsNothing);
    });

    testWidgets('empty: the panel without «نشر طلب شراء»', (t) async {
      await pumpFeedHome(t, FeedFake(sellerStatus: FeedSellerStatus.banned, empty: true), signedIn: true);
      expect(find.text('نشر طلب شراء'), findsNothing);
    });

    testWidgets('a seller who is not banned still sees both', (t) async {
      await pumpFeedHome(t, FeedFake(), signedIn: true);
      expect(find.byType(JNotice), findsNothing);
      await t.drag(find.byType(Scrollable).first, const Offset(0, -2000));
      await t.pumpAndSettle();
      expect(find.text('أرسل عرضك'), findsWidgets);
      expect(find.text('انشر إعلانك'), findsOneWidget);
    });
  });

  testWidgets('P4M-11: a block or unblock from the chat re-reads the feed', (t) async {
    final repo = FeedFake();
    await pumpFeedHome(t, repo, signedIn: true);
    final before = repo.listingReads;
    ProviderScope.containerOf(t.element(find.byType(FeedHomeScreen))).read(chatBlocksChangedProvider.notifier).fire();
    await t.pumpAndSettle();
    expect(repo.listingReads, greaterThan(before));
  });

  testWidgets('P4M-4: a guest who taps «إبلاغ عن الطلب» on the home board goes to sign-in', (t) async {
    await pumpFeedHome(t, FeedFake());
    // The board preview sits right above «انشر إعلانك».
    await t.scrollUntilVisible(find.text('انشر إعلانك'), 300, scrollable: find.byType(Scrollable).first);
    await t.tap(find.text('إبلاغ عن الطلب').first);
    await t.pumpAndSettle();
    expect(find.textContaining('login:'), findsOneWidget);
  });
}
