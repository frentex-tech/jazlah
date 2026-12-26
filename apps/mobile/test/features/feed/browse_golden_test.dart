import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_card.dart';

import '../../helpers/golden_fonts.dart';
import 'browse_screens_test.dart' show FeedFake, feedNear, pumpFeedHome;

/// Figma 131-48754 … 131-49916 in AR and EN; the seed's fixed clock keeps them stable. Made on Linux (CI).
void main() {
  setUpAll(loadGoldenFonts);

  for (final lang in ['ar', 'en']) {
    final filters = lang == 'ar' ? 'تصفية' : 'Filters';

    Future<void> golden(WidgetTester t, String name, [Finder? of]) =>
        expectLater(of ?? find.byType(MaterialApp), matchesGoldenFile('goldens/feed_${name}_$lang.png'));

    testWidgets('feed home default ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpFeedHome(t, FeedFake(), locale: lang);
      await golden(t, 'home');
    });

    // F-6: Arabic cities and names from the API, whole km, the line order kept in both languages.
    testWidgets('feed home with distance ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpFeedHome(t, FeedFake(), locale: lang, near: feedNear);
      await golden(t, 'home_near');
      await t.scrollUntilVisible(find.byType(FeedBuyRequestCard).first, 300, scrollable: find.byType(Scrollable).first);
      await golden(t, 'home_near_requests');
    });

    testWidgets('feed home filtered ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpFeedHome(t, FeedFake(), locale: lang);
      await t.tap(find.widgetWithText(JChip, lang == 'ar' ? 'برسيم' : 'Alfalfa'));
      await t.pumpAndSettle();
      await golden(t, 'home_filtered');
    });

    testWidgets('feed home loading ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpFeedHome(t, FeedFake(delay: const Duration(seconds: 1)), locale: lang);
      await golden(t, 'home_loading');
      await t.pumpAndSettle(const Duration(seconds: 1));
    });

    testWidgets('feed home empty ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpFeedHome(t, FeedFake(empty: true), locale: lang);
      await golden(t, 'home_empty');
    });

    testWidgets('feed home error ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpFeedHome(
        t,
        FeedFake(fail: const ApiError(code: 'INTERNAL')),
        locale: lang,
      );
      await golden(t, 'home_error');
    });

    testWidgets('feed home offline ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpFeedHome(
        t,
        FeedFake(fail: const ApiError(code: ApiError.network)),
        locale: lang,
      );
      await golden(t, 'home_offline');
    });

    // The sheet alone: the page under the scrim blends edge pixels differently per CPU.
    Future<void> sheet(WidgetTester t, String name, {FeedFake? repo, List<String> taps = const []}) async {
      await pumpFeedHome(t, repo ?? FeedFake(), locale: lang);
      await t.tap(find.bySemanticsLabel(filters).last);
      await t.pumpAndSettle();
      final inSheet = find.byType(JBottomSheet);
      for (final s in taps) {
        await t.tap(find.descendant(of: inSheet, matching: find.text(s)));
        await t.pumpAndSettle();
      }
      await golden(t, 'filter_$name', inSheet);
    }

    final ar = lang == 'ar';
    testWidgets('filter sheet default ($lang)', skip: !Platform.isLinux, (t) => sheet(t, 'default'));

    testWidgets(
      'filter sheet filled ($lang)',
      skip: !Platform.isLinux,
      (t) => sheet(t, 'filled', taps: ['الخرج', if (ar) 'برسيم' else 'Alfalfa']),
    );

    testWidgets(
      'filter sheet no results ($lang)',
      skip: !Platform.isLinux,
      (t) => sheet(t, 'no_results', taps: ['جدة']),
    );

    testWidgets('filter sheet loading ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpFeedHome(t, FeedFake(countDelay: const Duration(seconds: 2)), locale: lang);
      await t.tap(find.bySemanticsLabel(filters).last);
      // Past the sheet's slide-in, before the count answers (F-18: the old capture was mid-animation, blank).
      for (var i = 0; i < 10; i++) {
        await t.pump(const Duration(milliseconds: 50));
      }
      expect(find.byWidgetPredicate((w) => w is JButton && w.loading), findsOneWidget);
      await golden(t, 'filter_loading', find.byType(JBottomSheet));
      await t.pumpAndSettle(const Duration(seconds: 2));
    });

    testWidgets(
      'filter sheet error ($lang)',
      skip: !Platform.isLinux,
      (t) => sheet(t, 'error', repo: FeedFake(failCount: true)),
    );
  }
}
