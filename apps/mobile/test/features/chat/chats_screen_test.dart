import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart' show CatalogPage;
import 'package:jazlah/features/chat/chat_entry.dart';
import 'package:jazlah/features/chat/data/mock_chat_repository.dart';
import 'package:jazlah/features/chat/domain/chat.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/chat/presentation/chat_widgets.dart';
import 'package:jazlah/features/chat/presentation/chats_screen.dart';
import 'package:jazlah/features/chat/report/report_sheet.dart';
import 'package:jazlah/features/notifications/presentation/push_routing.dart';
import 'package:jazlah/l10n/app_localizations.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';

/// Sunday 27 December 2026, 10:45 in Riyadh.
final _now = DateTime.utc(2026, 12, 27, 7, 45);
DateTime _clock() => _now;

final AppLocalizations _ar = lookupAppLocalizations(const Locale('ar'));
final AppLocalizations _en = lookupAppLocalizations(const Locale('en'));

const _listing = ChatContext(
  type: ChatContextType.listing,
  id: 'l1',
  available: true,
  title: 'برسيم حجازي درجة أولى',
  priceHalalas: 3800,
  unit: 'bale',
  unitWeightKg: 20,
);

ChatContext _request(int quantity, String unit) => ChatContext(
  type: ChatContextType.buyRequest,
  id: 'r1',
  available: true,
  typeName: const {'ar': 'برسيم', 'en': 'Alfalfa'},
  quantity: quantity,
  unit: unit,
);

Conversation _conversation({
  String id = 'x1',
  String? name = 'سلطان القحطاني',
  ChatContext context = _listing,
  ChatMessageType type = ChatMessageType.text,
  String? body = 'تمام',
  int unread = 0,
  DateTime? at,
}) => Conversation(
  id: id,
  context: context,
  counterpartId: 'u-$id',
  counterpartName: name,
  lastMessage: ChatLastMessage(id: 'm-$id', type: type, body: body, sentByMe: false, at: at ?? _now),
  unreadCount: unread,
  blockedByMe: false,
  canSend: true,
  lastMessageAt: at ?? _now,
);

void main() {
  setUpAll(() async {
    await initializeDateFormatting();
    await loadGoldenFonts();
  });

  List<dynamic> overrides(_Repo repo, {SessionStatus session = SessionStatus.signedIn}) => [
    chatRepositoryProvider.overrideWithValue(repo),
    chatClockProvider.overrideWithValue(_clock),
    sessionProvider.overrideWith(() => _Session(session)),
  ];

  /// A 320x640 phone with the text at 1.3.
  void small(WidgetTester tester) {
    tester.view.physicalSize = const Size(320, 640);
    tester.platformDispatcher.textScaleFactorTestValue = 1.3;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
  }

  final login = GoRoute(
    path: Routes.phone,
    builder: (_, s) => Text('login from=${s.uri.queryParameters['from']}'),
  );

  group('list', () {
    Future<ProviderContainer> pump(WidgetTester tester, _Repo repo, {String locale = 'ar'}) async {
      final c = await tester.pumpScreen(
        const ChatsScreen(),
        overrides: overrides(repo),
        prefs: {'locale': locale, 'onboardingSeen': true},
        flags: {Feature.chat},
      );
      await tester.pumpAndSettle();
      return c;
    }

    testWidgets('shows each conversation with its listing, last message and time, and opens it', (tester) async {
      await pump(tester, _Repo());

      expect(find.text('المحادثات'), findsOneWidget);
      expect(find.text('مؤسسة وادي الخير للأعلاف'), findsOneWidget);
      expect(find.text('برسيم حجازي درجة أولى'), findsOneWidget);
      expect(find.text('هل التوصيل متاح إلى الرياض غدًا؟'), findsOneWidget);
      expect(find.text('10:42 ص'), findsOneWidget);
      expect(find.text('أمس'), findsOneWidget);
      expect(find.text('الخميس'), findsOneWidget);
      expect(find.text('الأربعاء'), findsOneWidget);

      await tester.tap(find.text('سلطان القحطاني'));
      await tester.pumpAndSettle();
      expect(find.text('route:/services/chats/c2'), findsOneWidget);
    });

    testWidgets('the badge counts the unread messages, and only a conversation with some has it', (tester) async {
      await pump(tester, _Repo()); // the first has two unread messages, the other three none

      expect(find.byType(JBadge), findsOneWidget);
      expect(find.widgetWithText(JBadge, '2'), findsOneWidget);
      expect(find.bySemanticsLabel(RegExp('رسالتان غير مقروءتين')), findsOneWidget);
    });

    testWidgets('times: Riyadh days, a weekday within a week, then the date', (tester) async {
      await pump(
        tester,
        _Repo(
          items: [
            _conversation(id: 'a', at: DateTime.utc(2026, 12, 26, 21, 5)), // 00:05 today in Riyadh
            _conversation(id: 'b', at: DateTime.utc(2026, 12, 26, 20, 55)), // 23:55 yesterday
            _conversation(id: 'c', at: DateTime.utc(2026, 12, 21, 9)),
            _conversation(id: 'd', at: DateTime.utc(2026, 12, 20, 9)),
          ],
        ),
      );

      expect(find.text('12:05 ص'), findsOneWidget);
      expect(find.text('أمس'), findsOneWidget);
      expect(find.text('الاثنين'), findsOneWidget);
      expect(find.text('20/12/2026'), findsOneWidget);
    });

    testWidgets('English', (tester) async {
      await pump(
        tester,
        _Repo(
          items: [
            _conversation(id: 'a', name: null, unread: 1, type: ChatMessageType.image, body: null),
            _conversation(
              id: 'b',
              name: 'Sultan',
              context: _request(5, 'ton'),
              at: _now.subtract(const Duration(days: 1)),
            ),
            _conversation(id: 'c', name: 'Saad', at: _now.subtract(const Duration(days: 3))),
          ],
        ),
        locale: 'en',
      );

      expect(find.text('Chats'), findsOneWidget);
      expect(find.text('Jazlah user'), findsOneWidget);
      expect(find.text('Photo'), findsOneWidget);
      expect(find.text('10:45 AM'), findsOneWidget);
      expect(find.text('Wanted: 5 tons of alfalfa'), findsOneWidget);
      expect(find.text('Yesterday'), findsOneWidget);
      expect(find.text('Thursday'), findsOneWidget);
      expect(find.bySemanticsLabel(RegExp('1 unread message')), findsOneWidget);
    });

    testWidgets('a photo without a caption says so, one with a caption shows it; no name reads Jazlah user', (
      tester,
    ) async {
      await pump(
        tester,
        _Repo(
          items: [
            _conversation(id: 'a', name: null, type: ChatMessageType.image, body: null),
            _conversation(id: 'b', type: ChatMessageType.image, body: 'صورة البرسيم'),
          ],
        ),
      );

      expect(find.text('مستخدم جزلة'), findsOneWidget);
      expect(find.text('صورة'), findsOneWidget);
      expect(find.byIcon(JIcons.image), findsOneWidget);
      expect(find.text('صورة البرسيم'), findsOneWidget);
    });

    testWidgets('a long business name and message are not cut', (tester) async {
      const name = 'مؤسسة وادي الخير للأعلاف';
      const body = 'هل التوصيل متاح إلى الرياض غدًا؟';
      await pump(
        tester,
        _Repo(
          items: [_conversation(id: 'a', name: name, body: body, unread: 2)],
        ),
      );
      for (final text in [name, body]) {
        expect(tester.renderObject<RenderParagraph>(find.text(text)).didExceedMaxLines, isFalse, reason: text);
      }
    });

    testWidgets('a buy request reads what is wanted; a removed context says so', (tester) async {
      await pump(
        tester,
        _Repo(
          items: [
            _conversation(id: 'a', context: _request(5, 'ton')),
            _conversation(
              id: 'b',
              context: const ChatContext(type: ChatContextType.listing, id: 'l', available: false),
            ),
            _conversation(
              id: 'c',
              context: const ChatContext(type: ChatContextType.buyRequest, id: 'r', available: false),
            ),
          ],
        ),
      );

      expect(find.text('مطلوب 5 أطنان برسيم'), findsOneWidget);
      expect(find.text('إعلان محذوف'), findsOneWidget);
      expect(find.text('طلب محذوف'), findsOneWidget);
      expect(find.byIcon(JIcons.shoppingCartSimple), findsNWidgets(2), reason: 'no photo: the request icon');
      expect(find.byIcon(JIcons.grains), findsOneWidget, reason: 'no photo: the feed icon');
    });

    testWidgets('the row is laid out as in Figma 131-43270', (tester) async {
      await pump(tester, _Repo());

      final thumb = tester.getRect(find.byType(ChatThumb).first);
      final time = tester.getRect(find.text('10:42 ص'));
      final badge = tester.getRect(find.byType(JBadge));
      expect(thumb.size, const Size(56, 56));
      expect(thumb.right, 390 - 16 - 1 - 12);
      expect(time.left, 16 + 1 + 12);
      expect(badge.height, 22);
      expect(badge.top - time.bottom, 8);
      expect(badge.right, moreOrLessEquals(time.right, epsilon: 0.5), reason: 'both start at the text side');
    });

    testWidgets('loading: five skeletons', (tester) async {
      final gate = Completer<void>();
      await tester.pumpScreen(const ChatsScreen(), overrides: overrides(_Repo()..gate = gate));
      await tester.pump();

      expect(find.byType(JSkeletonRow), findsNWidgets(5));
      gate.complete();
      await tester.pumpAndSettle();
      expect(find.byType(JSkeletonRow), findsNothing);
      expect(find.text('سلطان القحطاني'), findsOneWidget);
    });

    for (final (locale, title, body, action) in [
      ('ar', 'لا توجد محادثات بعد', 'ابدأ محادثة من صفحة أي إعلان لتسأل البائع عن الكمية والتوصيل.', 'تصفّح الإعلانات'),
      (
        'en',
        'No chats yet',
        'Start a chat from any listing to ask the seller about quantity and delivery.',
        'Browse listings',
      ),
    ]) {
      testWidgets('empty ($locale)', (tester) async {
        await pump(tester, _Repo(items: []), locale: locale);

        expect(find.text(title), findsOneWidget);
        expect(find.text(body), findsOneWidget);
        await tester.tap(find.widgetWithText(JButton, action));
        await tester.pumpAndSettle();
        expect(find.text('route:/services/feed'), findsOneWidget);
      });
    }

    for (final (locale, title, body, retry, title2) in [
      (
        'ar',
        'تعذّر تحميل المحادثات',
        'حدث خطأ أثناء جلب محادثاتك. حاول مرة أخرى.',
        'إعادة المحاولة',
        'لا يوجد اتصال بالإنترنت',
      ),
      (
        'en',
        "Couldn't load your chats",
        'Something went wrong while loading your chats. Try again.',
        'Try again',
        'No internet connection',
      ),
    ]) {
      testWidgets('error, then offline, then loaded by the retry ($locale)', (tester) async {
        final repo = _Repo()..failWith = const ApiError(code: 'INTERNAL');
        await pump(tester, repo, locale: locale);
        expect(find.text(title), findsOneWidget);
        expect(find.text(body), findsOneWidget);

        repo.failWith = const ApiError(code: ApiError.network);
        await tester.tap(find.widgetWithText(JButton, retry));
        await tester.pumpAndSettle();
        expect(find.text(title2), findsOneWidget);
        expect(find.text(title), findsNothing);

        repo.failWith = null;
        await tester.tap(find.widgetWithText(JButton, retry));
        await tester.pumpAndSettle();
        expect(find.text('سلطان القحطاني'), findsOneWidget);
      });
    }

    testWidgets('FEATURE_DISABLED: unavailable, with no retry', (tester) async {
      await pump(tester, _Repo()..failWith = const ApiError(code: 'FEATURE_DISABLED'));

      expect(find.text('الخدمة غير متاحة حاليًا'), findsOneWidget);
      expect(find.widgetWithText(JButton, 'رجوع'), findsOneWidget);
      expect(find.text('إعادة المحاولة'), findsNothing);
    });

    for (final locale in ['ar', 'en']) {
      testWidgets('fits 320x640 with the text at 1.3 ($locale)', (tester) async {
        await tester.pumpScreen(
          const ChatsScreen(),
          prefs: {'locale': locale, 'onboardingSeen': true},
          overrides: overrides(
            _Repo(
              items: [
                _conversation(
                  id: 'a',
                  name: 'مؤسسة وادي الخير للأعلاف والمواشي والتجارة',
                  context: _request(11, 'bag'),
                  body: 'هل التوصيل متاح إلى الرياض غدًا؟ أحتاج الكمية كاملة قبل الظهر',
                  unread: 120,
                ),
                _conversation(id: 'b', at: _now.subtract(const Duration(days: 4))),
                _conversation(id: 'c', at: DateTime.utc(2026, 10, 28)),
              ],
            ),
          ),
        );
        small(tester);
        await tester.pumpAndSettle();

        expect(tester.takeException(), isNull);
        expect(find.byType(ChatThumb), findsNWidgets(3));
        expect(find.text('99+'), findsOneWidget);
      });
    }
  });

  group('texts', () {
    test('a buy request by unit and count', () {
      const ar = {
        'bale': {1: 'بالة واحدة', 2: 'بالتان', 5: '5 بالات', 11: '11 بالة'},
        'bag': {1: 'كيس واحد', 2: 'كيسان', 5: '5 أكياس', 11: '11 كيسًا'},
        'ton': {1: 'طن واحد', 2: 'طنان', 5: '5 أطنان', 11: '11 طنًا'},
        'kg': {1: '1 كجم', 2: '2 كجم', 5: '5 كجم', 11: '11 كجم'},
      };
      const en = {
        'bale': {1: '1 bale', 2: '2 bales', 5: '5 bales', 11: '11 bales'},
        'bag': {1: '1 bag', 2: '2 bags', 5: '5 bags', 11: '11 bags'},
        'ton': {1: '1 ton', 2: '2 tons', 5: '5 tons', 11: '11 tons'},
        'kg': {1: '1 kg', 2: '2 kg', 5: '5 kg', 11: '11 kg'},
      };
      for (final unit in ar.keys) {
        for (final n in [1, 2, 5, 11]) {
          expect(chatContextTitle(_ar, _request(n, unit)), 'مطلوب ${ar[unit]![n]} برسيم');
          expect(chatContextTitle(_en, _request(n, unit)), 'Wanted: ${en[unit]![n]} of alfalfa');
        }
      }
    });

    test('a removed context in English', () {
      String title(ChatContextType type) => chatContextTitle(_en, ChatContext(type: type, id: 'x', available: false));
      expect(title(ChatContextType.listing), 'Removed listing');
      expect(title(ChatContextType.buyRequest), 'Removed request');
    });

    ChatContext priced(int? price, String? unit, [int? weight]) => ChatContext(
      type: ChatContextType.listing,
      id: 'l',
      available: true,
      priceHalalas: price,
      unit: unit,
      unitWeightKg: weight,
    );

    test('the price per unit', () {
      expect(chatContextPrice(_ar, _listing), '38.00 ر.س / بالة 20 كجم');
      expect(chatContextPrice(_ar, priced(3800, 'bale')), '38.00 ر.س / بالة');
      expect(chatContextPrice(_ar, priced(5200, 'bag', 50)), '52.00 ر.س / كيس 50 كجم');
      expect(chatContextPrice(_ar, priced(120000, 'ton')), '1,200.00 ر.س / طن');
      expect(chatContextPrice(_ar, priced(250, 'kg')), '2.50 ر.س / كجم');
      expect(chatContextPrice(_ar, priced(3800, 'crate', 20)), '38.00 ر.س');
      expect(chatContextPrice(_ar, priced(null, 'bale', 20)), isNull);
    });

    test('the price per unit in English, in the format the whole app uses', () {
      expect(chatContextPrice(_en, _listing), '38.00 SAR / 20 kg bale');
    });
  });

  group('ChatGate', () {
    /// The gate around the list; the returned list grows when anything asks for the repository.
    Future<List<_Repo>> pump(
      WidgetTester tester, {
      required SessionStatus session,
      Set<Feature> flags = const {Feature.chat},
      String locale = 'ar',
    }) async {
      final built = <_Repo>[];
      await tester.pumpScreen(
        const ChatGate(location: Routes.chats, child: ChatsScreen()),
        overrides: [
          ...overrides(_Repo(), session: session).skip(1),
          chatRepositoryProvider.overrideWith((_) {
            final repo = _Repo();
            built.add(repo);
            return repo;
          }),
        ],
        flags: flags,
        prefs: {'locale': locale, 'onboardingSeen': true},
        routes: [login],
      );
      await tester.pumpAndSettle();
      return built;
    }

    testWidgets('signed in with the flag on: the chats', (tester) async {
      final built = await pump(tester, session: SessionStatus.signedIn);
      expect(find.text('سلطان القحطاني'), findsOneWidget);
      expect(built, hasLength(1));
    });

    for (final (locale, title) in [
      ('ar', 'الخدمة غير متاحة حاليًا'),
      ('en', "This service isn't available right now"),
    ]) {
      testWidgets('flag off: unavailable, and nothing is read ($locale)', (tester) async {
        final built = await pump(tester, session: SessionStatus.signedIn, flags: {}, locale: locale);
        expect(find.text(title), findsOneWidget);
        expect(find.byType(ChatsScreen), findsNothing);
        expect(built, isEmpty);
      });
    }

    for (final (locale, title, action, session) in [
      ('ar', 'سجّل الدخول لعرض محادثاتك', 'تسجيل الدخول', SessionStatus.guest),
      ('en', 'Sign in to see your chats', 'Sign in', SessionStatus.signedOut),
    ]) {
      testWidgets('${session.name}: the sign-in panel, then /login and back here ($locale)', (tester) async {
        final built = await pump(tester, session: session, locale: locale);
        expect(find.text(title), findsOneWidget);
        expect(built, isEmpty);

        await tester.tap(find.widgetWithText(JButton, action));
        await tester.pumpAndSettle();
        expect(find.text('login from=/services/chats'), findsOneWidget);
      });
    }
  });

  group('openRequestChats', () {
    for (final (locale, title, empty) in [
      ('ar', 'ردود البائعين', 'لا توجد ردود بعد'),
      ('en', 'Seller replies', 'No replies yet'),
    ]) {
      testWidgets('shows only the chats about the request, and opens one ($locale)', (tester) async {
        final repo = _Repo();
        await repo.open(ChatContextType.buyRequest, 'r9');
        await tester.pumpScreen(
          Builder(
            builder: (context) => Column(
              children: [
                for (final id in ['r9', 'none'])
                  TextButton(onPressed: () => openRequestChats(context, id), child: Text(id)),
              ],
            ),
          ),
          overrides: overrides(repo),
          prefs: {'locale': locale, 'onboardingSeen': true},
          flags: {Feature.chat},
          routes: [
            GoRoute(
              path: Routes.chats,
              builder: (_, s) => ChatsScreen(requestId: s.uri.queryParameters['request']),
            ),
          ],
        );
        await tester.pumpAndSettle();
        await tester.tap(find.text('none'));
        await tester.pumpAndSettle();
        expect(find.text(title), findsOneWidget);
        expect(find.text(empty), findsOneWidget);
        await tester.tap(find.byIcon(locale == 'ar' ? JIcons.caretRight : JIcons.caretLeft));
        await tester.pumpAndSettle();

        await tester.tap(find.text('r9'));
        await tester.pumpAndSettle();
        expect(find.byType(ChatThumb), findsOneWidget);
        await tester.tap(find.text('محمد العتيبي'));
        await tester.pumpAndSettle();
        expect(find.text('route:/services/chats/c5'), findsOneWidget);
      });
    }
  });

  group('unblockUser', () {
    testWidgets('unblocks, and the chats that show it are read again without any push', (tester) async {
      final repo = _Repo()..silent = true;
      await repo.block('u-c1');
      late WidgetRef page;
      final app = await tester.pumpScreen(
        Consumer(
          builder: (_, ref, _) {
            page = ref;
            return const SizedBox();
          },
        ),
        overrides: overrides(repo),
        flags: {Feature.chat},
      );
      app
        ..listen(chatProvider('c1'), (_, _) {})
        ..listen(conversationsProvider(null), (_, _) {});
      await tester.pumpAndSettle();
      bool open() => app.read(chatProvider('c1')).requireValue.conversation.canSend;
      bool row() => app.read(conversationsProvider(null)).requireValue.items.firstWhere((c) => c.id == 'c1').canSend;
      expect((open(), row()), (false, false));
      expect(app.read(chatBlocksChangedProvider), 0);

      await unblockUser(page, 'u-c1');
      await tester.pumpAndSettle();
      expect((open(), row()), (true, true));
      expect(app.read(chatBlocksChangedProvider), 1);
    });

    testWidgets('a failure reaches the caller', (tester) async {
      final repo = _Repo()..failWith = const ApiError(code: ApiError.network);
      late WidgetRef page;
      await tester.pumpScreen(
        Consumer(
          builder: (_, ref, _) {
            page = ref;
            return const SizedBox();
          },
        ),
        overrides: overrides(repo),
      );
      await expectLater(unblockUser(page, 'u-c1'), throwsA(isA<ApiError>()));
    });
  });

  group('openConversation', () {
    /// A listing page at /feed/l9?src=home with the "chat with the seller" button, pressed.
    Future<void> press(
      WidgetTester tester,
      _Repo repo, {
      SessionStatus session = SessionStatus.signedIn,
      String contextType = 'feed_listing',
      String locale = 'ar',
      VoidCallback? onDone,
    }) async {
      await tester.pumpScreen(
        Builder(
          builder: (context) => TextButton(
            onPressed: () => unawaited(context.push('/feed/l9?src=home')),
            child: const Text('root'),
          ),
        ),
        overrides: overrides(repo, session: session),
        flags: {Feature.chat},
        prefs: {'locale': locale, 'onboardingSeen': true},
        routes: [
          login,
          GoRoute(
            path: '/feed/:id',
            builder: (_, _) => Scaffold(
              body: Consumer(
                builder: (context, ref, _) => TextButton(
                  onPressed: () async {
                    await openConversation(context, ref, contextType: contextType, contextId: 'l9');
                    onDone?.call();
                  },
                  child: const Text('chat'),
                ),
              ),
            ),
          ),
        ],
      );
      await tester.tap(find.text('root'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('chat'));
      await tester.pumpAndSettle();
    }

    for (final (code, type) in [
      ('feed_listing', ChatContextType.listing),
      ('feed_buy_request', ChatContextType.buyRequest),
    ]) {
      testWidgets('signed in: opens the $code conversation once, over the page', (tester) async {
        final repo = _Repo();
        await press(tester, repo, contextType: code);

        expect(repo.opened, [(type, 'l9')]);
        expect(find.text('route:/services/chats/c5'), findsOneWidget);
        await tester.binding.handlePopRoute();
        await tester.pumpAndSettle();
        expect(find.text('chat'), findsOneWidget);
      });
    }

    testWidgets('completes once the chat is on screen, not when it closes', (tester) async {
      var done = 0;
      final repo = _Repo();
      await press(tester, repo, onDone: () => done++);
      expect(find.text('route:/services/chats/c5'), findsOneWidget);
      expect(done, 1); // a button's loading state ends while the chat is still open

      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      expect(done, 1);
    });

    testWidgets('a guest: completes with the sign-in on screen', (tester) async {
      var done = 0;
      await press(tester, _Repo(), session: SessionStatus.guest, onDone: () => done++);
      expect(find.text('login from=/feed/l9?src=home'), findsOneWidget);
      expect(done, 1);
    });

    testWidgets('a guest signs in first and comes back to the page', (tester) async {
      final repo = _Repo();
      await press(tester, repo, session: SessionStatus.guest);

      expect(find.text('login from=/feed/l9?src=home'), findsOneWidget);
      expect(repo.opened, isEmpty);
    });

    for (final (error, locale, message) in [
      (
        const ApiError(code: 'FEED_LISTING_NOT_AVAILABLE', message: 'هذا الإعلان لم يعد متاحًا'),
        'ar',
        'هذا الإعلان لم يعد متاحًا',
      ),
      (
        const ApiError(code: 'USER_BLOCKED', message: 'لا يمكنك مراسلة هذا المستخدم'),
        'ar',
        'لا يمكنك مراسلة هذا المستخدم',
      ),
      (const ApiError(code: 'FEATURE_DISABLED', message: 'raw'), 'ar', 'الخدمة غير متاحة حاليًا'),
      (const ApiError(code: ApiError.network), 'ar', 'تعذّر الاتصال. تحقق من الإنترنت وحاول مرة أخرى.'),
      (const ApiError(code: ApiError.network), 'en', "Couldn't connect. Check your internet and try again."),
    ]) {
      testWidgets('${error.code} shows a toast and stays ($locale)', (tester) async {
        await press(tester, _Repo()..failWith = error, locale: locale);

        expect(find.widgetWithText(JToast, message), findsOneWidget);
        expect(find.text('chat'), findsOneWidget);
        expect(find.textContaining('route:'), findsNothing);
      });
    }
  });

  group('showReportSheet', () {
    /// Opens the sheet; the returned list gets what the future completes with.
    Future<List<bool>> open(
      WidgetTester tester,
      _Repo repo, {
      String targetType = 'conversation',
      String locale = 'ar',
      bool smallPhone = false,
    }) async {
      final results = <bool>[];
      await tester.pumpScreen(
        Scaffold(
          body: Consumer(
            builder: (context, ref, _) => TextButton(
              onPressed: () async =>
                  results.add(await showReportSheet(context, ref, targetType: targetType, targetId: 't1')),
              child: const Text('report'),
            ),
          ),
        ),
        overrides: overrides(repo),
        prefs: {'locale': locale, 'onboardingSeen': true},
      );
      if (smallPhone) small(tester);
      await tester.pumpAndSettle();
      await tester.tap(find.text('report'));
      await tester.pumpAndSettle();
      return results;
    }

    Future<void> tap(WidgetTester tester, String text) async {
      await tester.tap(find.text(text));
      await tester.pumpAndSettle();
    }

    JButton button(WidgetTester tester) => tester.widget<JButton>(find.byType(JButton));
    List<bool> checked(WidgetTester tester) => [
      for (final r in tester.widgetList<JRadio>(find.byType(JRadio))) r.checked,
    ];

    testWidgets('opened inside the tab shell, it covers the tab bar', (tester) async {
      await tester.pumpScreen(
        Scaffold(
          body: Navigator(
            onGenerateRoute: (_) => MaterialPageRoute<void>(
              builder: (_) => Consumer(
                builder: (context, ref, _) => TextButton(
                  onPressed: () => unawaited(showReportSheet(context, ref, targetType: 'listing', targetId: 't1')),
                  child: const Text('report'),
                ),
              ),
            ),
          ),
          bottomNavigationBar: const SizedBox(height: 80, child: Text('tabs')),
        ),
        overrides: overrides(_Repo()),
      );
      await tester.pumpAndSettle();
      await tap(tester, 'report');
      expect(tester.getBottomLeft(find.byType(BottomSheet)).dy, 844);
      expect(find.text('tabs').hitTestable(), findsNothing);
    });

    testWidgets('nothing can be sent until a reason is chosen', (tester) async {
      final repo = _Repo();
      await open(tester, repo);

      expect(find.text('لماذا تبلّغ؟'), findsOneWidget);
      expect(checked(tester), [false, false, false, false]);
      expect(button(tester).onPressed, isNull);
      await tap(tester, 'إرسال البلاغ');
      expect(repo.reports, isEmpty);
      expect(find.text('الإبلاغ عن المحادثة'), findsOneWidget);

      await tap(tester, 'سبب آخر');
      expect(checked(tester), [false, false, false, true]);
      expect(button(tester).onPressed, isNotNull);
    });

    for (final (i, targetType, code, arabic, english) in [
      (0, 'listing', 'offensive_content', 'محتوى مخالف أو مسيء', 'Offensive or prohibited content'),
      (1, 'buy_request', 'fraud', 'احتيال أو سعر مضلل', 'Fraud or misleading price'),
      (2, 'conversation', 'harassment', 'إزعاج أو تحرش', 'Harassment or spam'),
      (3, 'conversation', 'other', 'سبب آخر', 'Other reason'),
    ]) {
      for (final (locale, reason, send) in [('ar', arabic, 'إرسال البلاغ'), ('en', english, 'Send report')]) {
        testWidgets('$code about a $targetType ($locale)', (tester) async {
          final repo = _Repo();
          await open(tester, repo, targetType: targetType, locale: locale);
          expect(tester.widgetList<JRadio>(find.byType(JRadio)).elementAt(i).label, reason, reason: 'Figma order');

          await tap(tester, reason);
          await tap(tester, send);
          expect(repo.reports, [(targetType: targetType, targetId: 't1', reason: code)]);
        });
      }
    }

    testWidgets('while sending: the button spins, a second tap sends nothing and the reason is fixed', (tester) async {
      final repo = _Repo();
      await open(tester, repo);
      await tap(tester, 'احتيال أو سعر مضلل');
      final gate = repo.gate = Completer<void>();
      await tester.tap(find.text('إرسال البلاغ'));
      await tester.pump();

      expect(button(tester).loading, isTrue);
      expect(find.byType(CircularProgressIndicator), findsOneWidget);
      await tester.tap(find.text('إرسال البلاغ'));
      await tester.tap(find.text('سبب آخر'));
      await tester.pump();
      expect(checked(tester), [false, true, false, false]);

      gate.complete();
      await tester.pumpAndSettle();
      expect(repo.reports, [(targetType: 'conversation', targetId: 't1', reason: 'fraud')]);
      expect(find.text('وصل بلاغك'), findsOneWidget);
    });

    for (final (locale, reason, send, notice, retry, sent) in [
      (
        'ar',
        'احتيال أو سعر مضلل',
        'إرسال البلاغ',
        'تعذّر إرسال البلاغ. تحقق من اتصالك وحاول مرة أخرى.',
        'إعادة المحاولة',
        'وصل بلاغك',
      ),
      (
        'en',
        'Fraud or misleading price',
        'Send report',
        "Couldn't send the report. Check your connection and try again.",
        'Try again',
        'We got your report',
      ),
    ]) {
      testWidgets('a failure keeps the reason; the retry sends it ($locale)', (tester) async {
        final repo = _Repo()..failWith = const ApiError(code: ApiError.network);
        final results = await open(tester, repo, locale: locale);
        await tap(tester, reason);
        await tap(tester, send);

        expect(find.widgetWithText(JNotice, notice), findsOneWidget);
        expect(checked(tester), [false, true, false, false]);
        expect(repo.reports, isEmpty);

        repo.failWith = null;
        await tap(tester, retry);
        expect(repo.reports.single.reason, 'fraud');
        expect(find.text(sent), findsOneWidget);
        expect(find.byType(JNotice), findsNothing);
        expect(results, isEmpty, reason: 'still open');
      });
    }

    for (final (locale, type, title, reason, send, body, done) in [
      (
        'ar',
        'conversation',
        'الإبلاغ عن المحادثة',
        'سبب آخر',
        'إرسال البلاغ',
        'سنراجع المحادثة خلال 24 ساعة. يمكنك أيضًا حظر المستخدم من قائمة الخيارات.',
        'تم',
      ),
      ('ar', 'listing', 'الإبلاغ عن الإعلان', 'سبب آخر', 'إرسال البلاغ', 'سنراجع الإعلان خلال 24 ساعة.', 'تم'),
      ('ar', 'buy_request', 'الإبلاغ عن الطلب', 'سبب آخر', 'إرسال البلاغ', 'سنراجع الطلب خلال 24 ساعة.', 'تم'),
      (
        'en',
        'conversation',
        'Report chat',
        'Other reason',
        'Send report',
        "We'll review the chat within 24 hours. You can also block the user from the options menu.",
        'Done',
      ),
      (
        'en',
        'listing',
        'Report listing',
        'Other reason',
        'Send report',
        "We'll review the listing within 24 hours.",
        'Done',
      ),
      (
        'en',
        'buy_request',
        'Report request',
        'Other reason',
        'Send report',
        "We'll review the request within 24 hours.",
        'Done',
      ),
    ]) {
      testWidgets('$type: its title, the sent state, and true when done ($locale)', (tester) async {
        final results = await open(tester, _Repo(), targetType: type, locale: locale);
        expect(find.text(title), findsOneWidget);

        await tap(tester, reason);
        await tap(tester, send);
        expect(find.text(body), findsOneWidget);

        await tap(tester, done);
        expect(find.byType(JBottomSheet), findsNothing);
        expect(results, [true]);
      });
    }

    testWidgets('true after a report when the scrim closes it, false when nothing was sent', (tester) async {
      final repo = _Repo();
      final results = await open(tester, repo);
      await tap(tester, 'سبب آخر');
      await tester.tapAt(const Offset(195, 20));
      await tester.pumpAndSettle();
      expect(results, [false]);
      expect(repo.reports, isEmpty);

      await tap(tester, 'report');
      expect(checked(tester), [false, false, false, false], reason: 'a new sheet starts over');
      await tap(tester, 'سبب آخر');
      await tap(tester, 'إرسال البلاغ');
      await tester.tapAt(const Offset(195, 20));
      await tester.pumpAndSettle();
      expect(results, [false, true]);
    });

    for (final (locale, l10n) in [('ar', _ar), ('en', _en)]) {
      testWidgets('every state fits 320x640 with the text at 1.3 ($locale)', (tester) async {
        final repo = _Repo()..failWith = const ApiError(code: ApiError.network);
        await open(tester, repo, locale: locale, smallPhone: true);
        expect(tester.takeException(), isNull, reason: 'choosing');

        await tap(tester, l10n.chatReportFraud);
        await tap(tester, l10n.chatReportSend);
        expect(find.byType(JNotice), findsOneWidget);
        expect(tester.takeException(), isNull, reason: 'failed');

        repo.failWith = null;
        await tap(tester, l10n.retry);
        expect(find.text(l10n.chatReportSentTitle), findsOneWidget);
        expect(tester.takeException(), isNull, reason: 'sent');
      });
    }
  });

  test('a chat notification opens its chat; one without an id opens nothing', () {
    expect(notificationLocation('chat', 'c1'), '/services/chats/c1');
    expect(notificationLocation('chat', ''), isNull);
    expect(notificationLocation('chat', ' '), isNull);
    expect(notificationLocation('chat', null), isNull);
  });
}

class _Session extends SessionController {
  _Session(this.status);

  final SessionStatus status;

  @override
  SessionStatus build() => status;
}

/// The mock at the fixed clock, with its own rows when [items] is given.
class _Repo extends MockChatRepository {
  _Repo({this.items}) : super(delay: Duration.zero, now: _clock);

  final List<Conversation>? items;
  final opened = <(ChatContextType, String)>[];

  /// No push arrives (the socket is down).
  bool silent = false;

  @override
  void emit(ChatEvent e) {
    if (!silent) super.emit(e);
  }

  /// Holds the list and the report until it completes.
  Completer<void>? gate;

  @override
  Future<CatalogPage<Conversation>> conversations({String? requestId, String? cursor}) async {
    await gate?.future;
    final page = await super.conversations(requestId: requestId, cursor: cursor);
    return items == null ? page : CatalogPage(items!, null);
  }

  @override
  Future<Conversation> open(ChatContextType type, String contextId) {
    opened.add((type, contextId));
    return super.open(type, contextId);
  }

  @override
  Future<void> report({required String targetType, required String targetId, required String reason}) async {
    await gate?.future;
    await super.report(targetType: targetType, targetId: targetId, reason: reason);
  }
}
