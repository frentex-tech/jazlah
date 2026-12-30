import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/feed/data/feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/listing/listing_detail_screen.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_requests_screen.dart';
import 'package:jazlah/features/feed/presentation/requests/my_buy_request_card.dart';
import 'package:jazlah/features/feed/presentation/seller/my_listings_screen.dart';

import '../../helpers/pump_screen.dart';

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

class _Guest extends SessionController {
  @override
  SessionStatus build() => SessionStatus.guest;
}

MockFeedRepository _repo() => MockFeedRepository(delay: Duration.zero, now: () => DateTime.utc(2026, 12, 25, 9));

Future<String> _otherListingId() async {
  final repo = _repo();
  for (final l in (await repo.listings(const FeedListingFilters())).items) {
    final d = await repo.listingDetail(l.id);
    if (!d.isMine && d.canChat && d.listing.seller.phone != null) return l.id;
  }
  throw StateError('No non-mine listing with phone in MockFeedRepository');
}

Future<void> _pump(WidgetTester t, Widget screen, {required Set<Feature> flags, bool signedIn = true}) => t.pumpScreen(
  screen,
  flags: flags,
  prefs: const {'locale': 'en', 'onboardingSeen': true},
  overrides: [
    sessionProvider.overrideWith(signedIn ? _SignedIn.new : _Guest.new),
    feedRepositoryProvider.overrideWithValue(_repo()),
  ],
);

void main() {
  testWidgets('ListingDetailScreen hides Start chat when chat is off but keeps Call (signed in)', (t) async {
    final id = await _otherListingId();
    await _pump(t, ListingDetailScreen(id: id), flags: const {Feature.feed});
    await t.pumpAndSettle();
    expect(find.text('Start chat'), findsNothing);
    expect(find.text('Call'), findsOneWidget);
  });

  testWidgets('ListingDetailScreen hides Start chat for guest when chat is off', (t) async {
    final id = await _otherListingId();
    await _pump(t, ListingDetailScreen(id: id), flags: const {Feature.feed}, signedIn: false);
    await t.pumpAndSettle();
    expect(find.text('Start chat'), findsNothing);
  });

  testWidgets('ListingDetailScreen shows Start chat and Call when both flags are on', (t) async {
    final id = await _otherListingId();
    await _pump(t, ListingDetailScreen(id: id), flags: const {Feature.feed, Feature.chat});
    await t.pumpAndSettle();
    expect(find.text('Start chat'), findsOneWidget);
    expect(find.text('Call'), findsOneWidget);
  });

  testWidgets('BuyRequestsScreen hides Send offer and response counts when chat is off', (t) async {
    await _pump(t, const BuyRequestsScreen(), flags: const {Feature.feed});
    await t.pumpAndSettle();
    expect(find.text('Send your offer'), findsNothing);
    expect(find.textContaining('repl'), findsNothing);
  });

  testWidgets('BuyRequestsScreen shows Send offer when both flags are on', (t) async {
    await _pump(t, const BuyRequestsScreen(), flags: const {Feature.feed, Feature.chat});
    await t.pumpAndSettle();
    expect(find.text('Send your offer'), findsWidgets);
  });

  testWidgets('MyBuyRequestCard hides View replies and response counts when chat is off', (t) async {
    final mine = MyFeedBuyRequest(
      FeedBuyRequest(
        id: 'r-1',
        type: MockFeedRepository.seededTypes.first,
        quantity: 5,
        unit: FeedUnit.ton,
        city: 'الرياض',
        status: FeedBuyRequestStatus.open,
        expiresAt: DateTime.utc(2027, 1, 5),
        responsesCount: 2,
        requesterFirstName: 'منصور',
        createdAt: DateTime.utc(2026, 12, 25, 7),
      ),
      allowedActions: const [],
    );
    await _pump(
      t,
      Scaffold(body: MyBuyRequestCard(mine: mine)),
      flags: const {Feature.feed},
    );
    await t.pumpAndSettle();
    expect(find.text('View replies'), findsNothing);
    expect(find.textContaining('repl'), findsNothing);
  });

  testWidgets('MyBuyRequestCard shows View replies and response counts when both flags are on', (t) async {
    final mine = MyFeedBuyRequest(
      FeedBuyRequest(
        id: 'r-1',
        type: MockFeedRepository.seededTypes.first,
        quantity: 5,
        unit: FeedUnit.ton,
        city: 'الرياض',
        status: FeedBuyRequestStatus.open,
        expiresAt: DateTime.utc(2027, 1, 5),
        responsesCount: 2,
        requesterFirstName: 'منصور',
        createdAt: DateTime.utc(2026, 12, 25, 7),
      ),
      allowedActions: const [],
    );
    await _pump(
      t,
      Scaffold(body: MyBuyRequestCard(mine: mine)),
      flags: const {Feature.feed, Feature.chat},
    );
    await t.pumpAndSettle();
    expect(find.text('View replies'), findsOneWidget);
    expect(find.textContaining('repl'), findsWidgets);
  });

  testWidgets('MyListingsScreen hides conversation counts when chat is off', (t) async {
    await _pump(t, const MyListingsScreen(), flags: const {Feature.feed});
    await t.pumpAndSettle();
    expect(find.textContaining('chat'), findsNothing);
  });

  testWidgets('MyListingsScreen shows conversation counts when both flags are on', (t) async {
    await _pump(t, const MyListingsScreen(), flags: const {Feature.feed, Feature.chat});
    await t.pumpAndSettle();
    expect(find.textContaining('chat'), findsWidgets);
  });
}
