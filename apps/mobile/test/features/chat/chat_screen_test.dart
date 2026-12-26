import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart' show CatalogPage;
import 'package:jazlah/features/chat/data/mock_chat_repository.dart';
import 'package:jazlah/features/chat/domain/chat.dart';
import 'package:jazlah/features/chat/presentation/chat_bubbles.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/chat/presentation/chat_screen.dart';
import 'package:jazlah/features/complaints/presentation/complaints_providers.dart' show photoPickerProvider;
import 'package:jazlah/l10n/app_localizations.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';

/// Sunday 27 December 2026, 10:45 in Riyadh. The seed's c1 has m00001 (mine, 10:31, unread by them), m00002 (10:33)
/// and m00003 (10:42), both theirs and unread.
final _start = DateTime.utc(2026, 12, 27, 7, 45);
DateTime _now = _start;

AppLocalizations _l10n(String locale) => lookupAppLocalizations(Locale(locale));
final AppLocalizations _ar = _l10n('ar');

const _seller = 'مؤسسة وادي الخير للأعلاف';
const _mine = 'السلام عليكم، هل البرسيم الحجازي ما زال متوفرًا؟';
const _theirs = 'هل التوصيل متاح إلى الرياض غدًا؟';
const _offline = ApiError(code: ApiError.network);
const _internal = ApiError(code: 'INTERNAL');
const _oldLink = 'https://storage.test/old.webp';
const _freshLink = 'https://storage.test/fresh.webp';

final Uint8List _png = base64Decode(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
);

void main() {
  setUpAll(() async {
    await initializeDateFormatting();
    await loadGoldenFonts();
  });

  setUp(() {
    _now = _start;
    // The chat's photos are cached by message id, and the ids repeat from test to test.
    PaintingBinding.instance.imageCache
      ..clear()
      ..clearLiveImages();
  });

  List<dynamic> overrides(_Repo repo) => [
    chatRepositoryProvider.overrideWithValue(repo),
    chatClockProvider.overrideWithValue(() => _now),
    sessionProvider.overrideWith(_Session.new),
  ];

  Future<ProviderContainer> pump(
    WidgetTester tester,
    _Repo repo, {
    String locale = 'ar',
    String id = 'c1',
    String? name,
    bool settle = true,
    List<dynamic> extra = const [],
    Map<String, Object> prefs = const {},
  }) async {
    final c = await tester.pumpScreen(
      ChatScreen(id: id, name: name),
      overrides: [...overrides(repo), ...extra],
      prefs: {'locale': locale, 'onboardingSeen': true, ...prefs},
      flags: {Feature.chat},
    );
    if (settle) await tester.pumpAndSettle();
    return c;
  }

  final field = find.byType(TextField);
  final sendButton = find.byIcon(JIcons.paperPlaneTiltFill);
  final optionsButton = find.byIcon(JIcons.dotsThreeVertical);
  final attachButton = find.byIcon(JIcons.image);

  String typed(WidgetTester tester) => tester.widget<TextField>(field).controller!.text;

  Future<void> tapSend(WidgetTester tester, String text) async {
    await tester.enterText(field, text);
    await tester.tap(sendButton);
    await tester.pump();
  }

  Future<void> openOption(WidgetTester tester, String label) async {
    await tester.tap(optionsButton);
    await tester.pumpAndSettle();
    await tester.tap(find.text(label));
    await tester.pumpAndSettle();
  }

  /// Theirs, one line each, older than anything the test adds later.
  void history(_Repo repo, int count) {
    for (var i = 0; i < count; i++) {
      repo.receive('c1', 'رسالة رقم $i', notify: false);
    }
  }

  /// A picked photo that is really on the device.
  File photoFile() {
    final dir = Directory.systemTemp.createTempSync('chat_screen_test');
    addTearDown(() => dir.deleteSync(recursive: true));
    return File('${dir.path}/photo.png')..writeAsBytesSync(_png);
  }

  group('states', () {
    for (final locale in ['ar', 'en']) {
      final l10n = _l10n(locale);

      testWidgets('loading: the known name and skeletons, no composer, then the chat ($locale)', (tester) async {
        final gate = Completer<void>();
        await pump(tester, _Repo()..loadGate = gate, locale: locale, name: 'سلطان', settle: false);
        await tester.pump();

        final skeleton = find.byWidgetPredicate(
          (w) => w is Container && w.constraints?.maxHeight == 48 && w.decoration != null,
        );
        expect(find.text('سلطان'), findsOneWidget);
        expect(skeleton, findsNWidgets(4));
        expect(field, findsNothing);

        gate.complete();
        await tester.pumpAndSettle();
        expect(skeleton, findsNothing);
        expect(find.text(_seller), findsOneWidget);
        expect(field, findsOneWidget);
      });

      testWidgets('loaded: the card, the messages with their times, and the composer ($locale)', (tester) async {
        await pump(tester, _Repo(), locale: locale);

        final (price, day, times, hint) = locale == 'ar'
            ? ('38.00 ر.س / بالة 20 كجم', 'اليوم', ['10:31 ص', '10:33 ص', '10:42 ص'], 'اكتب رسالتك')
            : ('38.00 SAR / bale 20 kg', 'Today', ['10:31 AM', '10:33 AM', '10:42 AM'], 'Write a message');
        expect(find.text(_seller), findsOneWidget);
        expect(find.text('برسيم حجازي درجة أولى'), findsOneWidget);
        expect(find.text(price), findsOneWidget);
        expect(find.text(day), findsOneWidget);
        for (final t in times) {
          expect(find.text(t), findsOneWidget);
        }
        expect(find.text(hint), findsOneWidget);
        expect(tester.getTopLeft(find.text(_mine)).dy, lessThan(tester.getTopLeft(find.text(_theirs)).dy));

        // Mine at the end, theirs at the start.
        final mine = tester.getCenter(find.text(_mine)).dx;
        final theirs = tester.getCenter(find.text(_theirs)).dx;
        expect(mine, locale == 'ar' ? lessThan(theirs) : greaterThan(theirs));
      });

      testWidgets('empty about a listing: the action writes the question, the customer sends it ($locale)', (
        tester,
      ) async {
        final repo = _Repo();
        final c = await repo.open(ChatContextType.listing, 'new');
        await pump(tester, repo, id: c.id, locale: locale);

        final (title, body, action, question) = locale == 'ar'
            ? (
                'ابدأ المحادثة',
                'اسأل البائع عن الكمية أو موعد التسليم. الرسائل تبقى داخل جزلة.',
                'اسأل عن التوفر',
                'السلام عليكم، هل ما زال متوفرًا؟',
              )
            : (
                'Start the chat',
                'Ask the seller about quantity or delivery time. Messages stay inside Jazlah.',
                "Ask if it's available",
                'Hello, is this still available?',
              );
        expect(find.text(title), findsOneWidget);
        expect(find.text(body), findsOneWidget);

        await tester.tap(find.widgetWithText(JButton, action));
        await tester.pump();
        expect(typed(tester), question);
        expect(tester.widget<TextField>(field).focusNode!.hasFocus, isTrue);
        expect(repo.sent, isEmpty);

        await tester.tap(sendButton);
        await tester.pumpAndSettle();
        expect(repo.sent.single.body, question);
        expect(find.text(title), findsNothing);
        expect(find.byType(MessageBubble), findsOneWidget);
      });

      testWidgets('empty about a buy request: written for the seller, no action ($locale)', (tester) async {
        final repo = _Repo();
        final c = await repo.open(ChatContextType.buyRequest, 'r1');
        await pump(tester, repo, id: c.id, locale: locale);

        final (wanted, body) = locale == 'ar'
            ? (
                'مطلوب 5 أطنان برسيم',
                'أخبر المشتري بالكمية المتوفرة لديك والسعر وموعد التسليم. الرسائل تبقى داخل جزلة.',
              )
            : (
                'Wanted: 5 tons of alfalfa',
                'Tell the buyer what you have, your price and when you can deliver. Messages stay inside Jazlah.',
              );
        expect(find.text(wanted), findsOneWidget);
        expect(find.text(body), findsOneWidget);
        expect(find.byType(JButton), findsNothing);
        expect(field, findsOneWidget);
      });

      testWidgets('error, then offline, then loaded by the retry ($locale)', (tester) async {
        final repo = _Repo()..failWith = _internal;
        await pump(tester, repo, locale: locale);

        final (title, body, retry, offline) = locale == 'ar'
            ? (
                'تعذّر تحميل المحادثة',
                'حدث خطأ أثناء جلب الرسائل. حاول مرة أخرى.',
                'إعادة المحاولة',
                'لا يوجد اتصال بالإنترنت',
              )
            : (
                "Couldn't load the chat",
                'Something went wrong while loading the messages. Try again.',
                'Try again',
                'No internet connection',
              );
        expect(find.text(title), findsOneWidget);
        expect(find.text(body), findsOneWidget);
        expect(field, findsNothing);

        repo.failWith = _offline;
        await tester.tap(find.widgetWithText(JButton, retry));
        await tester.pumpAndSettle();
        expect(find.text(offline), findsOneWidget);

        repo.failWith = null;
        await tester.tap(find.widgetWithText(JButton, retry));
        await tester.pumpAndSettle();
        expect(find.text(_theirs), findsOneWidget);
      });

      testWidgets('NOT_FOUND: no retry, back leaves the page ($locale)', (tester) async {
        await tester.pumpPushed(
          const ChatScreen(id: 'gone'),
          overrides: overrides(_Repo()),
          flags: {Feature.chat},
          locale: locale,
        );

        final (title, body, back) = locale == 'ar'
            ? ('المحادثة غير موجودة', 'قد تكون حُذفت أو تخص حسابًا آخر.', 'رجوع')
            : ('Chat not found', 'It may have been removed, or it belongs to another account.', 'Back');
        expect(find.text(title), findsOneWidget);
        expect(find.text(body), findsOneWidget);
        expect(find.text(l10n.retry), findsNothing);
        expect(field, findsNothing);

        await tester.tap(find.widgetWithText(JButton, back));
        await tester.pumpAndSettle();
        expect(find.text('root'), findsOneWidget);
      });
    }
  });

  group('read-only', () {
    const texts = {
      ChatReadOnly.blockedByMe: (
        'قمت بحظر هذا المستخدم، ولا يمكنك مراسلته.',
        "You blocked this user and can't message them.",
      ),
      ChatReadOnly.banned: (
        'حسابك موقوف من سوق الأعلاف، ولا يمكنك إرسال رسائل.',
        "Your feed account is suspended, so you can't send messages.",
      ),
      ChatReadOnly.blockedMe: (
        'لا يمكنك إرسال رسائل في هذه المحادثة',
        "You can't send messages in this conversation",
      ),
      ChatReadOnly.other: (
        'لا يمكنك إرسال رسائل في هذه المحادثة',
        "You can't send messages in this conversation",
      ),
      ChatReadOnly.counterpartDeactivated: ('هذا الحساب غير متاح', 'This account is unavailable'),
      ChatReadOnly.contextUnavailable: (
        'هذا الإعلان لم يعد متاحًا. المحادثة للقراءة فقط.',
        'This listing is no longer available. The chat is read-only.',
      ),
    };

    test('every reason is covered', () => expect(texts.keys.toSet(), ChatReadOnly.values.toSet()));

    for (final MapEntry(key: reason, value: (ar, en)) in texts.entries) {
      for (final (locale, text) in [('ar', ar), ('en', en)]) {
        testWidgets('${reason.name}: its text replaces the composer, the messages stay ($locale)', (tester) async {
          final repo = _Repo();
          if (reason == ChatReadOnly.blockedByMe) {
            await repo.block('u-c1');
          } else {
            repo.setReadOnly('c1', reason);
          }
          await pump(tester, repo, locale: locale);

          expect(find.widgetWithText(JNotice, text), findsOneWidget);
          expect(field, findsNothing);
          expect(sendButton, findsNothing);
          expect(find.text(_theirs), findsOneWidget);
          // Only my own block can be lifted from here.
          expect(
            find.widgetWithText(JButton, _l10n(locale).chatUnblock),
            reason == ChatReadOnly.blockedByMe ? findsOneWidget : findsNothing,
          );
        });
      }
    }

    for (final (locale, text) in [
      ('ar', 'هذا الطلب لم يعد متاحًا. المحادثة للقراءة فقط.'),
      ('en', 'This request is no longer available. The chat is read-only.'),
    ]) {
      testWidgets('a closed buy request says "request" ($locale)', (tester) async {
        final repo = _Repo();
        final c = await repo.open(ChatContextType.buyRequest, 'r1');
        repo.setReadOnly(c.id, ChatReadOnly.contextUnavailable);
        await pump(tester, repo, id: c.id, locale: locale);
        expect(find.widgetWithText(JNotice, text), findsOneWidget);
      });
    }

    testWidgets('an empty chat that takes no messages offers no question', (tester) async {
      final repo = _Repo();
      final c = await repo.open(ChatContextType.listing, 'new');
      repo.setReadOnly(c.id, ChatReadOnly.contextUnavailable);
      await pump(tester, repo, id: c.id);

      expect(find.text(_ar.chatStartTitle), findsOneWidget);
      expect(find.widgetWithText(JButton, _ar.chatStartAction), findsNothing);
    });

    testWidgets('changes live, both ways', (tester) async {
      final repo = _Repo();
      await pump(tester, repo);
      expect(field, findsOneWidget);

      repo.setReadOnly('c1', ChatReadOnly.contextUnavailable);
      await tester.pumpAndSettle();
      expect(find.text(_ar.chatListingGone), findsOneWidget);
      expect(field, findsNothing);

      repo.setReadOnly('c1', null);
      await tester.pumpAndSettle();
      expect(field, findsOneWidget);
    });
  });

  group('days, times and ticks', () {
    for (final (locale, days, times) in [
      ('ar', ['الخميس', 'أمس', 'اليوم'], ['11:55 م', '12:05 ص', '2:00 م']),
      ('en', ['Thursday', 'Yesterday', 'Today'], ['11:55 PM', '12:05 AM', '2:00 PM']),
    ]) {
      testWidgets('one separator per Riyadh day, 12-hour Riyadh times ($locale)', (tester) async {
        _now = DateTime.utc(2026, 12, 24, 7, 45);
        final repo = _Repo();
        _now = DateTime.utc(2026, 12, 26, 20, 55); // 23:55 on Saturday in Riyadh
        repo.receive('c1', 'قبل منتصف الليل');
        _now = DateTime.utc(2026, 12, 26, 21, 5); // 00:05 on Sunday
        repo.receive('c1', 'بعد منتصف الليل');
        _now = DateTime.utc(2026, 12, 27, 11);
        repo.receive('c1', 'الظهر');
        await pump(tester, repo, locale: locale);

        final order = [
          find.text(days[0]),
          find.text(_mine),
          find.text(_theirs),
          find.text(days[1]),
          find.text('قبل منتصف الليل'),
          find.text(times[0]),
          find.text(days[2]),
          find.text('بعد منتصف الليل'),
          find.text(times[1]),
          find.text('الظهر'),
          find.text(times[2]),
        ];
        final tops = [for (final f in order) tester.getTopLeft(f).dy];
        expect(tops, [...tops]..sort());
        expect(find.byType(ChatDay), findsNWidgets(3));
      });
    }

    for (final (locale, sent, read) in [('ar', 'تم الإرسال', 'تمت القراءة'), ('en', 'Sent', 'Read')]) {
      testWidgets('the sent tick becomes the read ticks on chat.read ($locale)', (tester) async {
        final repo = _Repo();
        await pump(tester, repo, locale: locale);
        expect(find.byIcon(JIcons.check), findsOneWidget, reason: 'mine only: theirs have no tick');
        expect(find.byIcon(JIcons.checks), findsNothing);
        expect(find.bySemanticsLabel(RegExp(sent)), findsOneWidget);

        repo.counterpartReads('c1');
        await tester.pump();
        await tester.pump();
        expect(find.byIcon(JIcons.check), findsNothing);
        expect(find.byIcon(JIcons.checks), findsOneWidget);
        expect(find.bySemanticsLabel(RegExp(read)), findsOneWidget);
      });
    }

    testWidgets('my own chat.read does not tick my messages', (tester) async {
      final repo = _Repo();
      await pump(tester, repo); // opening the chat reads theirs, and the server says so
      expect(repo.reads, ['m00003']);
      expect(find.byIcon(JIcons.checks), findsNothing);
    });
  });

  group('sending', () {
    for (final (locale, sending) in [('ar', 'جارٍ الإرسال…'), ('en', 'Sending…')]) {
      testWidgets('the text shows at once, and stays one bubble once stored ($locale)', (tester) async {
        final gate = Completer<void>();
        final repo = _Repo()..sendGate = gate;
        await pump(tester, repo, locale: locale);
        await tapSend(tester, '  أحتاج 40 بالة  ');

        expect(find.text('أحتاج 40 بالة'), findsOneWidget);
        expect(find.byType(OutboxBubble), findsOneWidget);
        expect(find.text(sending), findsOneWidget);
        expect(typed(tester), isEmpty);

        gate.complete();
        for (var i = 0; i < 4; i++) {
          await tester.pump();
          expect(find.text('أحتاج 40 بالة'), findsOneWidget, reason: 'never twice, never gone');
        }
        await tester.pumpAndSettle();
        expect(find.byType(OutboxBubble), findsNothing);
        expect(find.text(sending), findsNothing);
        expect(find.byType(MessageBubble), findsNWidgets(4));
        expect(repo.sent, hasLength(1));
      });
    }

    testWidgets('nothing to send: spaces only', (tester) async {
      final repo = _Repo();
      await pump(tester, repo);
      await tapSend(tester, '   \n ');
      await tester.pumpAndSettle();
      expect(repo.sent, isEmpty);
      expect(find.byType(OutboxBubble), findsNothing);
    });

    testWidgets('sending from up the list comes back to the newest message', (tester) async {
      final repo = _Repo();
      history(repo, 15);
      await pump(tester, repo);
      await tester.drag(find.byType(ListView), const Offset(0, 500));
      await tester.pumpAndSettle();
      await tapSend(tester, 'وصلت');
      await tester.pumpAndSettle();
      expect(find.text('وصلت').hitTestable(), findsOneWidget);
    });

    for (final (locale, waiting) in [('ar', 'بانتظار الاتصال…'), ('en', 'Waiting for connection…')]) {
      testWidgets('offline: waits, and goes out after the reconnect ($locale)', (tester) async {
        final repo = _Repo()..sendError = _offline;
        await pump(tester, repo, locale: locale);
        await tapSend(tester, 'هل من جديد؟');
        await tester.pumpAndSettle();
        expect(find.text('هل من جديد؟'), findsOneWidget);
        expect(find.text(waiting), findsOneWidget);
        expect(find.text(_l10n(locale).chatFailed), findsNothing);

        repo
          ..sendError = null
          ..emit(const ChatReconnected());
        await tester.pumpAndSettle();
        expect(find.text(waiting), findsNothing);
        expect(find.byType(OutboxBubble), findsNothing);
        expect(find.text('هل من جديد؟'), findsOneWidget);
      });
    }

    for (final (locale, failed) in [
      ('ar', 'لم تُرسل الرسالة · أعد المحاولة'),
      ('en', 'Message not sent · Try again'),
    ]) {
      testWidgets('refused: the failed line, and a tap sends the same message again ($locale)', (tester) async {
        final repo = _Repo()..sendError = _internal;
        await pump(tester, repo, locale: locale);
        await tapSend(tester, 'هل من خصم؟');
        await tester.pumpAndSettle();
        expect(find.text(failed), findsOneWidget);

        repo.sendError = null;
        await tester.tap(find.text(failed));
        await tester.pumpAndSettle();
        expect(find.text(failed), findsNothing);
        expect(find.text('هل من خصم؟'), findsOneWidget);
        expect(repo.sent, hasLength(2));
        expect(repo.sent[1].id, repo.sent[0].id, reason: 'one clientMessageId for every attempt');
      });
    }

    testWidgets('scrolled messages stop a gap below the listing card', (tester) async {
      final repo = _Repo();
      history(repo, 30);
      await pump(tester, repo);
      final card = tester.getRect(find.ancestor(of: optionsButton, matching: find.byType(Container)).first);
      expect(tester.getTopLeft(find.byType(ListView)).dy - card.bottom, JSpace.s16);
      await tester.drag(find.byType(ListView), const Offset(0, 300));
      await tester.pump();
      expect(tester.getTopLeft(find.byType(ListView)).dy - card.bottom, JSpace.s16);
    });

    testWidgets('a long press on a failed message removes it for good', (tester) async {
      final repo = _Repo()..sendError = _internal;
      await pump(tester, repo);
      await tapSend(tester, 'هل من خصم؟');
      await tester.pumpAndSettle();

      await tester.longPress(find.text('هل من خصم؟'));
      await tester.pumpAndSettle();
      await tester.tapAt(const Offset(195, 20)); // closing the sheet keeps it
      await tester.pumpAndSettle();
      expect(find.text(_ar.chatFailed), findsOneWidget);

      await tester.longPress(find.text('هل من خصم؟'));
      await tester.pumpAndSettle();
      await tester.tap(find.text(_ar.delete));
      await tester.pumpAndSettle();
      expect(find.text('هل من خصم؟'), findsNothing);
      expect(repo.sent, hasLength(1));
    });

    testWidgets('FEED_BANNED: the bubble and the bar say why, and a tap does not send again', (tester) async {
      const reason = 'تم إيقافك من سوق الأعلاف';
      final repo = _Repo();
      await pump(tester, repo);
      repo
        ..connected =
            false // banned while the chat is open
        ..setReadOnly('c1', ChatReadOnly.banned)
        ..connected = true;
      await tapSend(tester, 'مرحبًا');
      await tester.pumpAndSettle();
      expect(find.text(reason), findsOneWidget);
      expect(find.text(_ar.chatBanned), findsOneWidget);
      expect(find.text(_ar.chatFailed), findsNothing);
      expect(field, findsNothing);

      await tester.tap(find.text('مرحبًا'));
      await tester.pumpAndSettle();
      expect(repo.sent, hasLength(1));

      await tester.longPress(find.text('مرحبًا'));
      await tester.pumpAndSettle();
      await tester.tap(find.text(_ar.delete));
      await tester.pumpAndSettle();
      expect(find.byType(OutboxBubble), findsNothing);
    });

    testWidgets('USER_BLOCKED: the bubble and the bar say why; once the block is over it can be sent', (tester) async {
      final repo = _Repo();
      await pump(tester, repo);
      repo
        ..connected =
            false // the block's event is missed
        ..setReadOnly('c1', ChatReadOnly.blockedMe)
        ..connected = true;
      await tapSend(tester, 'مرحبًا');
      await tester.pumpAndSettle();

      expect(find.text('لا يمكنك مراسلة هذا المستخدم'), findsOneWidget);
      expect(find.text(_ar.chatFailed), findsNothing);
      expect(find.text(_ar.chatBlockedMe), findsOneWidget);
      expect(field, findsNothing);

      repo.setReadOnly('c1', null);
      await tester.pumpAndSettle();
      await tester.tap(find.text(_ar.chatFailed));
      await tester.pumpAndSettle();
      expect(repo.stored, ['مرحبًا']);
      expect(find.byType(OutboxBubble), findsNothing);
    });
  });

  group('the offline queue', () {
    const written = ['الأولى', 'الثانية', 'الثالثة'];

    void expectDelivered(WidgetTester tester, _Repo repo) {
      expect(repo.stored, written);
      expect(find.byType(OutboxBubble), findsNothing);
      final tops = [
        for (final text in written) tester.getTopLeft(find.text(text)).dy, // each exactly once
      ];
      expect(tops, [...tops]..sort());
    }

    testWidgets('several messages are delivered in order after the reconnect', (tester) async {
      final repo = _Repo()..sendError = _offline;
      await pump(tester, repo);
      for (final text in written) {
        await tapSend(tester, text);
        await tester.pumpAndSettle();
      }
      expect(find.text(_ar.chatWaiting), findsNWidgets(3));
      expect(repo.stored, isEmpty);

      repo
        ..sendError = null
        ..emit(const ChatReconnected());
      await tester.pumpAndSettle();
      expectDelivered(tester, repo);
    });

    testWidgets('they survive the app being killed', (tester) async {
      final repo = _Repo()..sendError = _offline;
      final first = await pump(tester, repo);
      for (final text in written) {
        await tapSend(tester, text);
        await tester.pumpAndSettle();
      }
      final onDevice = first.read(prefsProvider).getString(ChatOutbox.storageKey)!;
      await tester.pumpWidget(const SizedBox());
      first.dispose();

      // Still offline when it opens again: they show as waiting.
      await pump(tester, repo, prefs: {ChatOutbox.storageKey: onDevice});
      expect(find.text(_ar.chatWaiting), findsNWidgets(3));
      expect(repo.stored, isEmpty);

      repo
        ..sendError = null
        ..emit(const ChatReconnected());
      await tester.pumpAndSettle();
      expectDelivered(tester, repo);
    });
  });

  group('attach', () {
    late List<(bool, int)> asked;
    setUp(() => asked = []);

    List<dynamic> picker(List<String> photos, {bool fail = false}) => [
      photoPickerProvider.overrideWithValue(({required camera, required max}) async {
        asked.add((camera, max));
        if (fail) throw Exception('denied');
        return photos;
      }),
    ];

    Future<void> pick(WidgetTester tester, String from) async {
      await tester.tap(attachButton);
      await tester.pumpAndSettle();
      await tester.tap(find.text(from));
      await tester.pumpAndSettle();
    }

    for (final (locale, camera, gallery) in [
      ('ar', 'التقاط صورة', 'اختيار من الصور'),
      ('en', 'Take a photo', 'Choose from photos'),
    ]) {
      testWidgets('camera or gallery, a preview, and its removal ($locale)', (tester) async {
        final l10n = _l10n(locale);
        final repo = _Repo();
        await pump(tester, repo, locale: locale, extra: picker([photoFile().path]));
        final preview = find.bySemanticsLabel('${l10n.chatImageLabel}, ${l10n.delete}');

        await pick(tester, camera);
        expect(asked, [(true, 1)]);
        expect(preview, findsOneWidget);
        expect(attachButton, findsNothing, reason: 'one photo per message');

        await tester.tap(preview);
        await tester.pump();
        expect(preview, findsNothing);

        await pick(tester, gallery);
        expect(asked, [(true, 1), (false, 1)]);
        expect(preview, findsOneWidget);
        expect(repo.sent, isEmpty);
      });
    }

    testWidgets('the photo goes with the text as its caption', (tester) async {
      final gate = Completer<void>();
      final repo = _Repo()..sendGate = gate;
      final photo = photoFile().path;
      await pump(tester, repo, extra: picker([photo]));
      await pick(tester, 'اختيار من الصور');
      await tapSend(tester, 'صورة الشحنة');

      expect(find.text('جارٍ الرفع…'), findsOneWidget);
      expect(find.text('صورة الشحنة'), findsOneWidget);
      expect(find.byIcon(JIcons.x), findsNothing, reason: 'the preview is gone');
      expect(attachButton, findsOneWidget);

      gate.complete();
      await tester.pumpAndSettle();
      expect((repo.sent.single.body, repo.sent.single.photoPath), ('صورة الشحنة', photo));
      expect(find.byType(OutboxBubble), findsNothing);
      expect(find.text('صورة الشحنة'), findsOneWidget);
    });

    testWidgets('a photo alone is enough', (tester) async {
      final repo = _Repo();
      final photo = photoFile().path;
      await pump(tester, repo, extra: picker([photo]));
      await pick(tester, 'التقاط صورة');
      await tester.tap(sendButton);
      await tester.pumpAndSettle();
      expect((repo.sent.single.body, repo.sent.single.photoPath), (null, photo));
    });

    testWidgets('cancelled, in the sheet or in the picker: nothing changes', (tester) async {
      await pump(tester, _Repo(), extra: picker([]));
      await tester.tap(attachButton);
      await tester.pumpAndSettle();
      await tester.tapAt(const Offset(195, 40)); // the barrier
      await tester.pumpAndSettle();
      expect(asked, isEmpty);

      await pick(tester, 'التقاط صورة');
      expect(asked, hasLength(1));
      expect(find.byIcon(JIcons.x), findsNothing);
      expect(attachButton, findsOneWidget);
      expect(find.byType(JToast), findsNothing);
    });

    for (final (locale, text) in [
      ('ar', 'تعذّر إضافة الصورة. تأكد من السماح بالوصول إلى الكاميرا أو الصور.'),
      ('en', "Couldn't add the photo. Check that the app may use the camera or your photos."),
    ]) {
      testWidgets('a picker failure says so ($locale)', (tester) async {
        await pump(tester, _Repo(), locale: locale, extra: picker([], fail: true));
        await pick(tester, _l10n(locale).complaintFromCamera);
        expect(find.widgetWithText(JToast, text), findsOneWidget);
        expect(attachButton, findsOneWidget);
      });
    }

    for (final (locale, text) in [
      ('ar', 'لم تعد الصورة موجودة على جهازك. أرفقها من جديد.'),
      ('en', 'The photo is no longer on your device. Attach it again.'),
    ]) {
      testWidgets('a retry after the file is gone says so and drops the message ($locale)', (tester) async {
        final file = photoFile();
        final repo = _Repo()..sendError = _internal;
        await pump(tester, repo, locale: locale, extra: picker([file.path]));
        await pick(tester, _l10n(locale).complaintFromGallery);
        await tapSend(tester, 'المخزن');
        await tester.pumpAndSettle();
        expect(find.byType(OutboxBubble), findsOneWidget);

        file.deleteSync();
        repo.sendError = null;
        await tester.tap(find.text(_l10n(locale).chatFailed));
        await tester.pumpAndSettle();
        expect(find.widgetWithText(JToast, text), findsOneWidget);
        expect(find.byType(OutboxBubble), findsNothing);
        expect(repo.sent, hasLength(1), reason: 'only the first attempt');
      });
    }
  });

  group('photos', () {
    /// Lets the photo load and decode; runs [body] with [http] behind every [NetworkImage].
    Future<void> withHttp(_Http http, Future<void> Function() body) async {
      debugNetworkImageHttpClientProvider = () => http;
      try {
        await body();
      } finally {
        debugNetworkImageHttpClientProvider = null;
      }
    }

    Future<void> load(WidgetTester tester) async {
      for (var i = 0; i < 10; i++) {
        await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 20)));
        await tester.pump();
      }
    }

    final shown = find.descendant(
      of: find.byType(MessageBubble),
      matching: find.byWidgetPredicate((w) => w is RawImage && w.image != null),
    );

    testWidgets('a good link loads without asking for another', (tester) async {
      final repo = _Repo()..receive('c1', 'المخزن اليوم', photo: _oldLink);
      await withHttp(_Http({_oldLink}), () async {
        await pump(tester, repo);
        await load(tester);
        expect(shown, findsOneWidget);
        expect(repo.refreshed, isEmpty);
        expect(find.bySemanticsLabel(RegExp(_ar.chatImageLabel)), findsWidgets);
      });
    });

    testWidgets('an expired link is refreshed once, and the fresh one shows', (tester) async {
      final repo = _Repo()..freshLink = _freshLink;
      final m = repo.receive('c1', null, photo: _oldLink);
      final http = _Http({_freshLink});
      await withHttp(http, () async {
        await pump(tester, repo);
        await load(tester);
        expect(repo.refreshed, [m.id]);
        expect(http.asked, [_oldLink, _freshLink]);
        expect(shown, findsOneWidget);
        expect(find.text(_ar.chatImageFailed), findsNothing);
      });
    });

    for (final (locale, failed, retry) in [
      ('ar', 'تعذّر تحميل الصورة', 'إعادة المحاولة'),
      ('en', "Couldn't load the photo", 'Try again'),
    ]) {
      testWidgets('still failing: the placeholder, and its retry asks again ($locale)', (tester) async {
        final repo = _Repo()
          ..receive('c1', null, photo: _oldLink)
          ..freshLink = _freshLink;
        final http = _Http({});
        await withHttp(http, () async {
          await pump(tester, repo, locale: locale);
          await load(tester);
          expect(find.text(failed), findsOneWidget);
          expect(repo.refreshed, hasLength(1), reason: 'once by itself, never in a loop');

          http.good.add(_freshLink);
          await tester.tap(find.text(retry));
          await load(tester);
          expect(repo.refreshed, hasLength(2));
          expect(find.text(failed), findsNothing);
          expect(shown, findsOneWidget);
        });
      });
    }

    testWidgets('no fresh link to be had: the placeholder with the retry', (tester) async {
      final repo = _Repo()
        ..receive('c1', null, photo: _oldLink)
        ..refreshError = _offline
        ..freshLink = _freshLink;
      await withHttp(_Http({_freshLink}), () async {
        await pump(tester, repo);
        await load(tester);
        expect(find.text(_ar.chatImageFailed), findsOneWidget);
        expect(repo.refreshed, hasLength(1));

        repo.refreshError = null;
        await tester.tap(find.text(_ar.retry));
        await load(tester);
        expect(shown, findsOneWidget);
      });
    });
  });

  group('options', () {
    for (final locale in ['ar', 'en']) {
      final l10n = _l10n(locale);

      testWidgets('report opens the sheet for this conversation ($locale)', (tester) async {
        final repo = _Repo();
        await pump(tester, repo, locale: locale);
        await openOption(tester, locale == 'ar' ? 'إبلاغ عن المحادثة' : 'Report chat');

        expect(find.text(locale == 'ar' ? 'الإبلاغ عن المحادثة' : 'Report chat'), findsOneWidget);
        await tester.tap(find.text(l10n.chatReportFraud));
        await tester.pump();
        await tester.tap(find.text(l10n.chatReportSend));
        await tester.pumpAndSettle();
        expect(repo.reports.single, (targetType: 'conversation', targetId: 'c1', reason: 'fraud'));
        expect(find.text(l10n.chatReportSentTitle), findsOneWidget);
      });

      testWidgets('block asks first, then the bar replaces the composer; the bar unblocks ($locale)', (tester) async {
        final repo = _Repo();
        await pump(tester, repo, locale: locale);
        final (option, title, confirm, blocked, unblock) = locale == 'ar'
            ? ('حظر المستخدم', 'حظر هذا المستخدم؟', 'حظر', 'قمت بحظر هذا المستخدم، ولا يمكنك مراسلته.', 'إلغاء الحظر')
            : (
                'Block user',
                'Block this user?',
                'Block',
                "You blocked this user and can't message them.",
                'Unblock',
              );
        await openOption(tester, option);
        expect(find.text(title), findsOneWidget);
        expect(find.text(l10n.chatBlockBody), findsOneWidget);
        expect(repo.blocks, isEmpty);

        await tester.tap(find.widgetWithText(JButton, confirm));
        await tester.pumpAndSettle();
        expect(repo.blocks, ['block u-c1']);
        expect(find.text(blocked), findsOneWidget);
        expect(field, findsNothing);

        await tester.tap(find.widgetWithText(JButton, unblock));
        await tester.pumpAndSettle();
        expect(repo.blocks, ['block u-c1', 'unblock u-c1']);
        expect(find.text(blocked), findsNothing);
        expect(field, findsOneWidget);
      });

      testWidgets('a failed block and a failed unblock say so and change nothing ($locale)', (tester) async {
        final repo = _Repo();
        await pump(tester, repo, locale: locale);
        final (blockFailed, unblockFailed) = locale == 'ar'
            ? ('تعذّر حظر المستخدم. حاول مرة أخرى.', 'تعذّر إلغاء الحظر. حاول مرة أخرى.')
            : ("Couldn't block the user. Try again.", "Couldn't unblock the user. Try again.");

        repo.failWith = _internal;
        await openOption(tester, l10n.chatBlockOption);
        await tester.tap(find.widgetWithText(JButton, l10n.chatBlockConfirm));
        await tester.pumpAndSettle();
        expect(find.widgetWithText(JToast, blockFailed), findsOneWidget);
        expect(field, findsOneWidget);

        repo.failWith = null;
        await repo.block('u-c1');
        await tester.pump(const Duration(seconds: 4)); // the toast leaves
        await tester.pumpAndSettle();
        repo.failWith = _internal;
        await tester.tap(find.widgetWithText(JButton, l10n.chatUnblock));
        await tester.pumpAndSettle();
        expect(find.widgetWithText(JToast, unblockFailed), findsOneWidget);
        expect(find.text(l10n.chatBlockedByMe), findsOneWidget);
      });
    }

    testWidgets('cancel does nothing, in the menu and in the dialog', (tester) async {
      final repo = _Repo();
      await pump(tester, repo);
      await openOption(tester, 'إلغاء');
      expect(find.text('حظر المستخدم'), findsNothing);

      await openOption(tester, 'حظر المستخدم');
      await tester.tap(find.widgetWithText(JButton, 'إلغاء'));
      await tester.pumpAndSettle();
      expect(find.text('حظر هذا المستخدم؟'), findsNothing);
      expect(repo.blocks, isEmpty);
      expect(repo.reports, isEmpty);
      expect(field, findsOneWidget);
    });

    testWidgets('blocked: the menu offers the unblock instead', (tester) async {
      final repo = _Repo();
      await repo.block('u-c1');
      await pump(tester, repo);
      await tester.tap(optionsButton);
      await tester.pumpAndSettle();
      expect(find.text('حظر المستخدم'), findsNothing);

      await tester.tap(find.descendant(of: find.byType(JBottomSheet), matching: find.text('إلغاء الحظر')));
      await tester.pumpAndSettle();
      expect(repo.blocks, ['block u-c1', 'unblock u-c1']);
      expect(field, findsOneWidget);
    });
  });

  group('older messages', () {
    // 43 in all: pages of 20, 20 and 3.
    testWidgets('scrolling up loads the older page once, and what is on screen holds', (tester) async {
      final gate = Completer<void>();
      final repo = _Repo()..pageGate = gate;
      history(repo, 40);
      await pump(tester, repo);
      expect(repo.pages, 0);

      await tester.drag(find.byType(ListView), const Offset(0, 3000));
      await tester.pump();
      expect(repo.pages, 1);
      await tester.drag(find.byType(ListView), const Offset(0, 500)); // up to the spinner it added
      for (var i = 0; i < 20; i++) {
        await tester.pump(const Duration(milliseconds: 100)); // the spinner never settles; the scroll does
      }
      expect(repo.pages, 1);
      expect(find.byType(CircularProgressIndicator), findsOneWidget);
      final before = tester.getTopLeft(find.text('رسالة رقم 20')).dy;

      gate.complete();
      await tester.pumpAndSettle();
      expect(find.byType(CircularProgressIndicator), findsNothing);
      expect(tester.getTopLeft(find.text('رسالة رقم 20')).dy, before);
      expect(find.text('رسالة رقم 19'), findsOneWidget);
      expect(repo.pages, 1);

      await tester.drag(find.byType(ListView), const Offset(0, 5000));
      await tester.pumpAndSettle();
      await tester.drag(find.byType(ListView), const Offset(0, 5000));
      await tester.pumpAndSettle();
      expect(repo.pages, 2);
      expect(find.text(_mine), findsOneWidget, reason: 'the first message of the chat');
    });

    for (final (locale, failed, retry) in [
      ('ar', 'تعذّر تحميل المزيد.', 'إعادة المحاولة'),
      ('en', "Couldn't load more.", 'Try again'),
    ]) {
      testWidgets('a failed page waits for its retry ($locale)', (tester) async {
        final repo = _Repo()..pageError = _offline;
        history(repo, 40);
        await pump(tester, repo, locale: locale);
        await tester.drag(find.byType(ListView), const Offset(0, 3000));
        await tester.pumpAndSettle();
        await tester.drag(find.byType(ListView), const Offset(0, 3000));
        await tester.pumpAndSettle();
        expect(find.text(failed), findsOneWidget);
        expect(repo.pages, 1, reason: 'scrolling does not hammer a failing page');

        repo.pageError = null;
        await tester.tap(find.text(retry));
        await tester.pumpAndSettle();
        expect(repo.pages, 2);
        expect(find.text(failed), findsNothing);
        expect(find.text('رسالة رقم 19'), findsOneWidget);
      });
    }
  });

  group('marking read', () {
    testWidgets('at the newest message: on opening, then for each that arrives', (tester) async {
      final repo = _Repo();
      await pump(tester, repo);
      expect(repo.reads, ['m00003']);
      final m = repo.receive('c1', 'جديدة');
      await tester.pumpAndSettle();
      expect(repo.reads, ['m00003', m.id]);
    });

    testWidgets('not while scrolled up; sent on the way back down', (tester) async {
      final repo = _Repo();
      history(repo, 18);
      await pump(tester, repo);
      await tester.drag(find.byType(ListView), const Offset(0, 500));
      await tester.pumpAndSettle();
      repo.reads.clear();

      final m = repo.receive('c1', 'جديدة');
      await tester.pumpAndSettle();
      expect(repo.reads, isEmpty);

      await tester.drag(find.byType(ListView), const Offset(0, -1500));
      await tester.pumpAndSettle();
      expect(find.text('جديدة').hitTestable(), findsOneWidget);
      expect(repo.reads, [m.id]);
    });

    testWidgets('not under another page; sent on return', (tester) async {
      final repo = _Repo();
      await pump(tester, repo);
      repo.reads.clear();
      final router = GoRouter.of(tester.element(find.byType(ChatScreen)));
      unawaited(router.push<void>('/other'));
      await tester.pumpAndSettle();
      expect(find.text('route:/other'), findsOneWidget);

      final m = repo.receive('c1', 'جديدة');
      await tester.pumpAndSettle();
      expect(repo.reads, isEmpty);

      router.pop();
      await tester.pumpAndSettle();
      expect(repo.reads, [m.id]);
    });

    testWidgets('not with the app in the background; sent when it comes back', (tester) async {
      final repo = _Repo();
      await pump(tester, repo);
      repo.reads.clear();
      void to(List<AppLifecycleState> states) => states.forEach(tester.binding.handleAppLifecycleStateChanged);
      to([AppLifecycleState.inactive, AppLifecycleState.hidden, AppLifecycleState.paused]);
      final m = repo.receive('c1', 'جديدة');
      await tester.pump();
      expect(repo.reads, isEmpty);

      to([AppLifecycleState.hidden, AppLifecycleState.inactive, AppLifecycleState.resumed]);
      await tester.pumpAndSettle();
      expect(repo.reads, [m.id]);
    });

    testWidgets('a failed one is sent again at the next look', (tester) async {
      final repo = _Repo()..readError = _offline;
      await pump(tester, repo);
      expect(repo.reads, isNotEmpty);
      repo
        ..reads.clear()
        ..readError = null;
      tester.binding
        ..handleAppLifecycleStateChanged(AppLifecycleState.inactive)
        ..handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpAndSettle();
      expect(repo.reads, ['m00003']);
    });
  });

  group('input and semantics', () {
    testWidgets('the text stops at 2000 characters', (tester) async {
      final repo = _Repo();
      await pump(tester, repo);
      await tester.enterText(field, 'ب' * 2001);
      expect(typed(tester), hasLength(2000));
      await tester.tap(sendButton);
      await tester.pumpAndSettle();
      expect(repo.stored.single, hasLength(2000));
    });

    testWidgets('tashkeel and joined emoji count in full, and are never cut in the middle', (tester) async {
      await pump(tester, _Repo());
      await tester.enterText(field, 'بَ' * 2000);
      expect(typed(tester), 'بَ' * 1000);
      await tester.enterText(field, 'ب${'😀' * 1000}');
      expect(typed(tester), 'ب${'😀' * 999}');
    });

    for (final (locale, attach, send, options) in [
      ('ar', 'إرفاق صورة', 'إرسال', 'خيارات المحادثة'),
      ('en', 'Attach a photo', 'Send', 'Chat options'),
    ]) {
      testWidgets('attach, send and options are named buttons of 44 or more ($locale)', (tester) async {
        await pump(tester, _Repo(), locale: locale);
        for (final label in [attach, send, options]) {
          final button = find.bySemanticsLabel(label);
          expect(
            tester.getSemantics(button),
            isSemantics(label: label, isButton: true, hasTapAction: true),
          );
          final size = tester.getSize(button);
          expect(size.width, greaterThanOrEqualTo(44));
          expect(size.height, greaterThanOrEqualTo(44));
        }
      });
    }
  });

  group('fits 320x640 with the text at 1.3', () {
    Future<Finder> tapOption(WidgetTester tester, String label, Finder then) async {
      await openOption(tester, label);
      return then;
    }

    final photoPath = photoPickerProvider.overrideWithValue(({required camera, required max}) async => ['/gone.png']);

    /// Each state: what the server has before the page opens, then what the customer does, giving what must show.
    final states =
        <
          String,
          (
            FutureOr<void> Function(_Repo repo)?,
            FutureOr<Finder> Function(WidgetTester tester, _Repo repo, AppLocalizations l10n),
          )
        >{
          'loaded': (null, (_, _, _) => find.text(_theirs)),
          'loading': ((r) => r.loadGate = Completer<void>(), (_, _, _) => find.text(_seller)),
          'error': ((r) => r.failWith = _internal, (_, _, l) => find.text(l.chatErrorTitle)),
          'offline': ((r) => r.failWith = _offline, (_, _, l) => find.text(l.offlineTitle)),
          'not found': (
            (r) => r.failWith = const ApiError(code: 'NOT_FOUND'),
            (_, _, l) => find.text(l.chatNotFoundTitle),
          ),
          for (final reason in ChatReadOnly.values)
            'read-only ${reason.name}': (
              (r) => reason == ChatReadOnly.blockedByMe ? r.block('u-c1') : r.setReadOnly('c1', reason),
              (_, _, _) => find.byType(JNotice),
            ),
          'waiting': (
            (r) => r.sendError = _offline,
            (t, r, l) async {
              await tapSend(t, 'أحتاج 40 بالة. هل التوصيل متاح إلى الرياض غدًا؟');
              await t.pumpAndSettle();
              return find.text(l.chatWaiting);
            },
          ),
          'failed': (
            (r) => r.sendError = _internal,
            (t, _, l) async {
              await tapSend(t, 'أحتاج 40 بالة. هل التوصيل متاح إلى الرياض غدًا؟');
              await t.pumpAndSettle();
              return find.text(l.chatFailed);
            },
          ),
          'photo with a caption that failed to load': (
            (r) => r.receive('c1', 'صورة المخزن اليوم قبل التحميل', photo: _oldLink),
            (t, _, l) async {
              await t.pumpAndSettle();
              return find.text(l.chatImageFailed);
            },
          ),
          'a long draft with a photo': (
            null,
            (t, _, l) async {
              await t.tap(attachButton);
              await t.pumpAndSettle();
              await t.tap(find.text(l.complaintFromCamera));
              await t.pumpAndSettle();
              await t.enterText(field, 'سطر طويل من الكلام ' * 30);
              await t.pumpAndSettle();
              return find.byIcon(JIcons.x);
            },
          ),
          'a failed older page': (
            (r) {
              history(r, 40);
              r.pageError = _offline;
            },
            (t, _, l) async {
              for (var i = 0; i < 2; i++) {
                await t.drag(find.byType(ListView), const Offset(0, 4000));
                await t.pumpAndSettle();
              }
              return find.text(l.loadMoreFailed);
            },
          ),
          'the attach sheet': (
            null,
            (t, _, l) async {
              await t.tap(attachButton);
              await t.pumpAndSettle();
              return find.text(l.complaintFromGallery);
            },
          ),
          'the options': (
            null,
            (t, _, l) async {
              await t.tap(optionsButton);
              await t.pumpAndSettle();
              return find.text(l.chatBlockOption);
            },
          ),
          'the block dialog': (null, (t, _, l) => tapOption(t, l.chatBlockOption, find.text(l.chatBlockBody))),
          'the report sheet': (null, (t, _, l) => tapOption(t, l.chatReportOption, find.text(l.chatReportWhy))),
          'a toast': (
            null,
            (t, r, l) async {
              await openOption(t, l.chatBlockOption);
              r.failWith = _internal;
              await t.tap(find.widgetWithText(JButton, l.chatBlockConfirm));
              await t.pumpAndSettle();
              return find.text(l.chatBlockFailed);
            },
          ),
        };

    void small(WidgetTester tester) {
      tester.view.physicalSize = const Size(320, 640);
      tester.platformDispatcher.textScaleFactorTestValue = 1.3;
      addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    }

    for (final locale in ['ar', 'en']) {
      for (final MapEntry(key: name, value: (before, act)) in states.entries) {
        testWidgets('$name ($locale)', (tester) async {
          final repo = _Repo();
          await before?.call(repo);
          final c = await pump(
            tester,
            repo,
            locale: locale,
            name: _seller,
            settle: false,
            extra: [photoPath],
          );
          small(tester);
          await tester.pumpAndSettle();
          final shown = await act(tester, repo, _l10n(locale));

          expect(shown, findsOneWidget);
          expect(tester.takeException(), isNull);
          // A message left waiting keeps the outbox's retry timer.
          await tester.pumpWidget(const SizedBox());
          c.dispose();
        });
      }

      for (final type in ChatContextType.values) {
        testWidgets('empty ${type.name} ($locale)', (tester) async {
          final repo = _Repo();
          final c = await repo.open(type, 'new');
          await pump(tester, repo, id: c.id, locale: locale, settle: false);
          small(tester);
          await tester.pumpAndSettle();
          expect(find.text(_l10n(locale).chatStartTitle), findsOneWidget);
          expect(tester.takeException(), isNull);
        });
      }
    }
  });
}

class _Session extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

/// The mock at the test's clock, recording the calls; each call can be held or refused.
class _Repo extends MockChatRepository {
  _Repo() : super(delay: Duration.zero, now: () => _now);

  /// Every attempt, stored or not.
  final sent = <OutboxMessage>[];
  final stored = <String?>[];
  final reads = <String>[];
  final refreshed = <String>[];
  final blocks = <String>[];

  /// The older pages asked for.
  int pages = 0;

  /// False loses the pushes.
  bool connected = true;
  ApiError? sendError;
  ApiError? readError;
  ApiError? pageError;
  ApiError? refreshError;
  Completer<void>? loadGate;
  Completer<void>? sendGate;
  Completer<void>? pageGate;

  /// The link [message] answers with; null keeps the old one.
  String? freshLink;

  @override
  void emit(ChatEvent e) {
    if (connected) super.emit(e);
  }

  @override
  Future<Conversation> conversation(String id) async {
    await loadGate?.future;
    return super.conversation(id);
  }

  @override
  Future<CatalogPage<ChatMessage>> messages(String conversationId, {String? cursor}) async {
    if (cursor != null) {
      pages++;
      await pageGate?.future;
      if (pageError case final e?) throw e;
    }
    return super.messages(conversationId, cursor: cursor);
  }

  @override
  Future<ChatMessage> message(String conversationId, String messageId) async {
    refreshed.add(messageId);
    if (refreshError case final e?) throw e;
    final m = await super.message(conversationId, messageId);
    return ChatMessage(
      id: m.id,
      conversationId: m.conversationId,
      clientMessageId: m.clientMessageId,
      sentByMe: m.sentByMe,
      type: m.type,
      createdAt: m.createdAt,
      body: m.body,
      image: ChatImage(url: freshLink ?? m.image!.url),
      readAt: m.readAt,
    );
  }

  @override
  Future<ChatMessage> send(OutboxMessage message) async {
    sent.add(message);
    await sendGate?.future;
    if (sendError case final e?) throw e;
    final m = await super.send(message);
    stored.add(m.body);
    return m;
  }

  @override
  Future<Conversation> markRead(String conversationId, String upToMessageId) async {
    reads.add(upToMessageId);
    if (readError case final e?) throw e;
    return super.markRead(conversationId, upToMessageId);
  }

  @override
  Future<void> block(String userId) async {
    await super.block(userId);
    blocks.add('block $userId');
  }

  @override
  Future<void> unblock(String userId) async {
    await super.unblock(userId);
    blocks.add('unblock $userId');
  }
}

/// Storage: 200 with a photo for the [good] links, 403 for the others.
class _Http extends Fake implements HttpClient {
  _Http(this.good);

  final Set<String> good;
  final asked = <String>[];

  @override
  Future<HttpClientRequest> getUrl(Uri url) async {
    asked.add('$url');
    return _Request(ok: good.contains('$url'));
  }
}

class _Request extends Fake implements HttpClientRequest {
  _Request({required this.ok});

  final bool ok;

  @override
  Future<HttpClientResponse> close() async =>
      _Response(ok ? HttpStatus.ok : HttpStatus.forbidden, ok ? _png : const []);
}

class _Response extends StreamView<List<int>> implements HttpClientResponse {
  _Response(this.statusCode, List<int> bytes) : contentLength = bytes.length, super(Stream.value(bytes));

  @override
  final int statusCode;
  @override
  final int contentLength;
  @override
  HttpClientResponseCompressionState get compressionState => HttpClientResponseCompressionState.notCompressed;
  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}
