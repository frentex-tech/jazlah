import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/feed/data/feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_form_screen.dart';
import 'package:jazlah/features/feed/presentation/seller/post_listing_screen.dart';
import 'package:jazlah/features/feed/presentation/seller/seller_apply_screen.dart';

import '../../helpers/pump_screen.dart';

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

class _SlowFeed extends MockFeedRepository {
  _SlowFeed({super.sellerStatus})
    : super(delay: Duration.zero, now: () => DateTime.utc(2026, 12, 25, 9));
}

Future<void> _pumpForm(WidgetTester t, Widget form, FeedRepository repo) => t.pumpPushed(
  form,
  locale: 'en',
  overrides: [
    sessionProvider.overrideWith(_SignedIn.new),
    feedRepositoryProvider.overrideWithValue(repo),
  ],
);

void main() {
  testWidgets('PostListingScreen asks before discarding dirty form on header and system Back', (t) async {
    final repo = _SlowFeed();
    await _pumpForm(t, const PostListingScreen(), repo);

    // Clean form pops immediately on header Back.
    await t.tap(find.bySemanticsLabel('Back'));
    await t.pumpAndSettle();
    expect(find.text('root'), findsOneWidget);

    // Re-open and type into title field.
    await t.tap(find.text('root'));
    await t.pumpAndSettle();
    await t.enterText(find.byType(TextField).first, 'Fresh alfalfa');
    await t.pumpAndSettle();

    // Header Back asks; Cancel stays.
    await t.tap(find.bySemanticsLabel('Back'));
    await t.pumpAndSettle();
    expect(find.text('Discard changes?'), findsOneWidget);
    await t.tap(find.text('Cancel'));
    await t.pumpAndSettle();
    expect(find.byType(PostListingScreen), findsOneWidget);

    // System Back asks; Discard pops.
    await t.binding.handlePopRoute();
    await t.pumpAndSettle();
    expect(find.text('Discard changes?'), findsOneWidget);
    await t.tap(find.text('Discard'));
    await t.pumpAndSettle();
    expect(find.text('root'), findsOneWidget);
  });

  testWidgets('SellerApplyScreen asks before discarding dirty form on header and system Back', (t) async {
    final repo = _SlowFeed(sellerStatus: FeedSellerStatus.none);
    await _pumpForm(t, const SellerApplyScreen(), repo);

    // Clean form pops immediately.
    await t.tap(find.bySemanticsLabel('Back'));
    await t.pumpAndSettle();
    expect(find.text('root'), findsOneWidget);

    // Dirty form asks on system Back.
    await t.tap(find.text('root'));
    await t.pumpAndSettle();
    await t.enterText(find.byType(TextField).first, 'Al Waha Feed');
    await t.pumpAndSettle();

    await t.binding.handlePopRoute();
    await t.pumpAndSettle();
    expect(find.text('Discard changes?'), findsOneWidget);
    await t.tap(find.text('Discard'));
    await t.pumpAndSettle();
    expect(find.text('root'), findsOneWidget);
  });

  testWidgets('SellerApplyScreen asks on system Back when only the notes were typed', (t) async {
    await _pumpForm(t, const SellerApplyScreen(), _SlowFeed(sellerStatus: FeedSellerStatus.none));
    await t.enterText(find.byType(TextField).last, 'Open all week');
    await t.pumpAndSettle();

    await t.binding.handlePopRoute();
    await t.pumpAndSettle();
    expect(find.text('Discard changes?'), findsOneWidget);
  });

  testWidgets('BuyRequestFormScreen asks before discarding dirty form on header and system Back', (t) async {
    final repo = _SlowFeed();
    await _pumpForm(t, const BuyRequestFormScreen(), repo);

    // Clean form pops immediately.
    await t.tap(find.bySemanticsLabel('Back'));
    await t.pumpAndSettle();
    expect(find.text('root'), findsOneWidget);

    // Dirty form asks on header Back.
    await t.tap(find.text('root'));
    await t.pumpAndSettle();
    await t.enterText(find.byType(TextField).first, '5');
    await t.pumpAndSettle();

    await t.tap(find.bySemanticsLabel('Back'));
    await t.pumpAndSettle();
    expect(find.text('Discard changes?'), findsOneWidget);
    await t.tap(find.text('Cancel'));
    await t.pumpAndSettle();
    expect(find.byType(BuyRequestFormScreen), findsOneWidget);

    // System Back asks; Discard pops.
    await t.binding.handlePopRoute();
    await t.pumpAndSettle();
    expect(find.text('Discard changes?'), findsOneWidget);
    await t.tap(find.text('Discard'));
    await t.pumpAndSettle();
    expect(find.text('root'), findsOneWidget);
  });
}
