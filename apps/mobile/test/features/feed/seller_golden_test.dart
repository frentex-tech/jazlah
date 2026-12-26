import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/seller/my_listings_screen.dart';
import 'package:jazlah/features/feed/presentation/seller/post_listing_screen.dart';
import 'package:jazlah/features/feed/presentation/seller/seller_apply_screen.dart';

import '../../helpers/golden_fonts.dart';
import 'seller_screens_test.dart' show FakeFeed, pumpSeller, rejectedApplication, tapIn;

const _edit = '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21';

/// Saving never answers, so the button stays in its loading state.
class _Saving extends FakeFeed {
  @override
  Future<MyFeedListing> updateListing(String id, FeedListingDraft draft) => Completer<MyFeedListing>().future;
}

class _SlowMe extends FakeFeed {
  @override
  Future<FeedMe> me() => Completer<FeedMe>().future;
}

FeedMe _me(FeedSellerStatus s, {FeedSellerApplication? application}) => FeedMe(
  sellerStatus: s,
  application: application,
  listingCounts: const FeedListingCounts(),
  maxActiveListings: 20,
);

void main() {
  setUpAll(loadGoldenFonts);

  // (name, screen, repository, then a step before the capture). Figma frames in spec-C.
  final cases = <(String, Widget, FakeFeed Function(), Future<void> Function(WidgetTester, String)?)>[
    ('post_default', const PostListingScreen(), FakeFeed.new, null),
    (
      'post_error',
      const PostListingScreen(),
      FakeFeed.new,
      (t, lang) => tapIn(t, find.text(lang == 'ar' ? 'نشر الإعلان' : 'Publish listing')),
    ),
    ('post_denied', const PostListingScreen(), () => FakeFeed(sellerStatus: FeedSellerStatus.none), null),
    ('edit_default', const PostListingScreen(editId: _edit), FakeFeed.new, null),
    (
      'edit_saving',
      const PostListingScreen(editId: _edit),
      _Saving.new,
      (t, lang) async {
        final save = find.text(lang == 'ar' ? 'حفظ التعديلات' : 'Save changes');
        await t.ensureVisible(save);
        await t.pumpAndSettle();
        await t.tap(save);
        await t.pump();
        await t.pump(const Duration(milliseconds: 100));
      },
    ),
    ('apply_default', const SellerApplyScreen(), () => FakeFeed(sellerStatus: FeedSellerStatus.none), null),
    (
      'apply_error',
      const SellerApplyScreen(),
      () => FakeFeed(sellerStatus: FeedSellerStatus.none),
      (t, lang) => tapIn(t, find.text(lang == 'ar' ? 'إرسال الطلب' : 'Submit application')),
    ),
    ('apply_pending', const SellerApplyScreen(), () => FakeFeed(sellerStatus: FeedSellerStatus.pending), null),
    (
      'apply_rejected',
      const SellerApplyScreen(),
      () => FakeFeed(
        sellerStatus: FeedSellerStatus.rejected,
        meValue: _me(FeedSellerStatus.rejected, application: rejectedApplication()),
      ),
      null,
    ),
    // Banned before ever selling (a banned ex-seller gets the suspension panel, P4M-2).
    ('apply_banned', const SellerApplyScreen(), () => FakeFeed(meValue: _me(FeedSellerStatus.banned)), null),
    ('my_live', const MyListingsScreen(), FakeFeed.new, null),
    (
      'my_removed',
      const MyListingsScreen(),
      FakeFeed.new,
      (t, lang) => tapIn(t, find.textContaining(lang == 'ar' ? 'محذوفة (' : 'Removed (')),
    ),
    ('my_empty', const MyListingsScreen(), () => FakeFeed(meValue: _me(FeedSellerStatus.approved)), null),
    ('my_denied', const MyListingsScreen(), () => FakeFeed(sellerStatus: FeedSellerStatus.none), null),
    // P4M-2 read-only for a banned seller; P4M-8 pending applicant.
    ('my_banned', const MyListingsScreen(), () => FakeFeed(sellerStatus: FeedSellerStatus.banned), null),
    ('my_pending', const MyListingsScreen(), () => FakeFeed(sellerStatus: FeedSellerStatus.pending), null),
  ];

  for (final lang in ['ar', 'en']) {
    for (final (name, screen, repo, step) in cases) {
      testWidgets(
        '$name ($lang)',
        // Text rasterises differently per OS: the goldens are made and checked on Linux (CI).
        skip: !Platform.isLinux,
        (t) async {
          await pumpSeller(t, screen, repo(), locale: lang);
          await step?.call(t, lang);
          await expectLater(find.byWidget(screen), matchesGoldenFile('goldens/seller_${name}_$lang.png'));
        },
      );
    }

    testWidgets('my_loading ($lang)', skip: !Platform.isLinux, (t) async {
      const screen = MyListingsScreen();
      await pumpSeller(t, screen, _SlowMe(), locale: lang);
      await expectLater(find.byWidget(screen), matchesGoldenFile('goldens/seller_my_loading_$lang.png'));
    });

    testWidgets('my_error ($lang)', skip: !Platform.isLinux, (t) async {
      const screen = MyListingsScreen();
      await pumpSeller(
        t,
        screen,
        FakeFeed(meError: const ApiError(code: 'INTERNAL')),
        locale: lang,
      );
      await expectLater(find.byWidget(screen), matchesGoldenFile('goldens/seller_my_error_$lang.png'));
    });
  }
}
