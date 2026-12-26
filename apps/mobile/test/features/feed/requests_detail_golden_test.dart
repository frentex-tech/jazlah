import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/feed/data/feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/listing/listing_detail_screen.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_form_screen.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_requests_screen.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';
import 'my_buy_requests_test.dart' show MyRequestsFake, pumpMine, tab;
import 'requests_detail_screens_test.dart' show RequestsFake, hailListingId, mineListingId, pumpRequests;

/// Figma 131-50100 … 131-51160 in AR and EN. The seed's times are relative to the clock and «عضو منذ» is a fixed
/// date, so the text doesn't change with the day they run. Made on Linux (CI).
void main() {
  setUpAll(loadGoldenFonts);

  for (final lang in ['ar', 'en']) {
    Future<void> golden(String name) =>
        expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/feed_${name}_$lang.png'));

    Future<void> loading(WidgetTester t, Widget screen, String name) async {
      await t.pumpScreen(
        screen,
        prefs: {'locale': lang, 'onboardingSeen': true},
        overrides: [feedRepositoryProvider.overrideWithValue(MockFeedRepository())],
      );
      await t.pump();
      await golden(name);
      await t.pump(const Duration(seconds: 1));
    }

    testWidgets('board default ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(t, const BuyRequestsScreen(), RequestsFake(), locale: lang);
      await golden('requests');
    });

    testWidgets('board loading ($lang)', skip: !Platform.isLinux, (t) async {
      await loading(t, const BuyRequestsScreen(), 'requests_loading');
    });

    testWidgets('board empty ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(t, const BuyRequestsScreen(), RequestsFake(empty: true), locale: lang);
      await golden('requests_empty');
    });

    testWidgets('board error ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(
        t,
        const BuyRequestsScreen(),
        RequestsFake(fail: const ApiError(code: 'INTERNAL')),
        locale: lang,
      );
      await golden('requests_error');
    });

    testWidgets('form default ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(t, const BuyRequestFormScreen(), RequestsFake(), signedIn: true, locale: lang);
      await golden('request_form');
    });

    testWidgets('form error: a cleared quantity ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(t, const BuyRequestFormScreen(), RequestsFake(), signedIn: true, locale: lang);
      final quantity = find.byType(TextField).first;
      await t.enterText(quantity, '5');
      await t.enterText(quantity, '');
      await t.pumpAndSettle();
      await golden('request_form_error');
    });

    testWidgets('form filled ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(t, const BuyRequestFormScreen(), RequestsFake(), signedIn: true, locale: lang);
      await t.tap(find.byType(JChip).first);
      await t.enterText(find.byType(TextField).first, '5');
      await t.pumpAndSettle();
      await golden('request_form_filled');
    });

    testWidgets('form banned ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(
        t,
        const BuyRequestFormScreen(),
        RequestsFake(sellerStatus: FeedSellerStatus.banned),
        signedIn: true,
        locale: lang,
      );
      await golden('request_form_banned');
    });

    testWidgets('listing default ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(t, const ListingDetailScreen(id: hailListingId), RequestsFake(), signedIn: true, locale: lang);
      await golden('listing');
    });

    testWidgets('listing blocked ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(
        t,
        const ListingDetailScreen(id: hailListingId),
        RequestsFake(blocked: true),
        signedIn: true,
        locale: lang,
      );
      await golden('listing_blocked');
    });

    testWidgets('listing loading ($lang)', skip: !Platform.isLinux, (t) async {
      await loading(t, const ListingDetailScreen(id: mineListingId), 'listing_loading');
    });

    testWidgets('listing removed ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(t, const ListingDetailScreen(id: 'l-removed-mine'), RequestsFake(), locale: lang);
      await golden('listing_removed');
    });

    testWidgets('listing unavailable ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(t, const ListingDetailScreen(id: 'l-concentrate-mine'), RequestsFake(), locale: lang);
      await golden('listing_unavailable');
    });

    testWidgets('listing error ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpRequests(
        t,
        const ListingDetailScreen(id: mineListingId),
        RequestsFake(fail: const ApiError(code: 'INTERNAL')),
        locale: lang,
      );
      await golden('listing_error');
    });
  }

  // «طلباتي» (pattern, no Figma frame): the open tab and the removed tab.
  group('my buy requests', () {
    for (final lang in ['ar', 'en']) {
      testWidgets('open ($lang)', skip: !Platform.isLinux, (t) async {
        await pumpMine(t, MyRequestsFake(), locale: lang);
        await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/feed_my_requests_$lang.png'));
      });

      testWidgets('removed ($lang)', skip: !Platform.isLinux, (t) async {
        await pumpMine(t, MyRequestsFake(), locale: lang);
        await tab(t, lang == 'ar' ? 'محذوفة من الإدارة' : 'Removed by admin');
        await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/feed_my_requests_removed_$lang.png'));
      });
    }
  });
}
