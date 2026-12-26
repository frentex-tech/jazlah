import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/chat/data/mock_chat_repository.dart';
import 'package:jazlah/features/chat/domain/chat.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/chat/presentation/chat_screen.dart';
import 'package:jazlah/features/chat/presentation/chats_screen.dart';
import 'package:jazlah/l10n/app_localizations.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';

/// Sunday 27 December 2026, 10:45 in Riyadh.
final _now = DateTime.utc(2026, 12, 27, 7, 45);

void main() {
  setUpAll(() async {
    await loadGoldenFonts();
    await initializeDateFormatting();
  });

  for (final lang in ['ar', 'en']) {
    final l10n = lookupAppLocalizations(Locale(lang));

    void golden(String name, Future<void> Function(WidgetTester t, MockChatRepository repo) act, {Widget? screen}) {
      testWidgets(
        'chat $name layout ($lang)',
        // Text rasterises differently per OS: the goldens are made and checked on Linux (CI).
        skip: !Platform.isLinux,
        (t) async {
          final repo = MockChatRepository(now: () => _now, delay: Duration.zero);
          await t.pumpPushed(
            screen ?? const ChatScreen(id: 'c1'),
            overrides: [
              chatRepositoryProvider.overrideWithValue(repo),
              chatClockProvider.overrideWithValue(() => _now),
              chatOnProvider.overrideWithValue(true),
            ],
            locale: lang,
          );
          await act(t, repo);
          await t.pumpAndSettle();
          await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/chat_${name}_$lang.png'));
        },
      );
    }

    golden('list', (_, _) async {}, screen: const ChatsScreen());
    golden('failed', (t, repo) async {
      repo.failWith = const ApiError(code: 'X');
      await t.enterText(find.byType(TextField), 'أحتاج 40 حزمة. هل التوصيل متاح إلى الرياض غدًا؟');
      await t.tap(find.bySemanticsLabel(l10n.chatSend));
      await t.pumpAndSettle();
      FocusManager.instance.primaryFocus?.unfocus(); // no blinking cursor
    });
    golden('refused', (t, repo) async {
      repo.failWith = ApiError(
        code: 'FEED_BANNED',
        message: lang == 'ar' ? 'تم إيقافك من سوق الأعلاف' : "You've been suspended from the feed marketplace.",
      );
      await t.enterText(find.byType(TextField), 'أحتاج 40 حزمة. هل التوصيل متاح إلى الرياض غدًا؟');
      await t.tap(find.bySemanticsLabel(l10n.chatSend));
      await t.pumpAndSettle();
      FocusManager.instance.primaryFocus?.unfocus(); // no blinking cursor
    });
    golden('blocked', (_, repo) => repo.block('u-c1'));
    golden('removed', (_, repo) async => repo.setReadOnly('c1', ChatReadOnly.contextUnavailable));
    golden('options', (t, _) => t.tap(find.bySemanticsLabel(l10n.chatOptions)));
    golden('report', (t, _) async {
      await t.tap(find.bySemanticsLabel(l10n.chatOptions));
      await t.pumpAndSettle();
      await t.tap(find.text(l10n.chatReportOption));
      await t.pumpAndSettle();
      await t.tap(find.text(l10n.chatReportFraud));
    });
  }
}
