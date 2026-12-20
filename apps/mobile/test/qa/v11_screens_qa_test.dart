// QA for every v1.1 screen behind a flag: Arabic (RTL) and English, text scale 1.0 and 1.3, no overflow
// (an overflow fails the test), labeled tap targets and tap target size. The app has no dark theme.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/charity/data/charity_repository.dart';
import 'package:jazlah/features/charity/domain/charity.dart';
import 'package:jazlah/features/charity/presentation/charity_providers.dart';
import 'package:jazlah/features/charity/presentation/charity_screens.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/cms/data/cms_repository.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:jazlah/features/cms/presentation/cms_providers.dart';
import 'package:jazlah/features/cms/presentation/content_page_screen.dart';
import 'package:jazlah/features/complaints/presentation/complaints_screen.dart';
import 'package:jazlah/features/complaints/presentation/new_complaint_screen.dart';
import 'package:jazlah/features/loyalty/presentation/points_screens.dart';
import 'package:jazlah/features/orders/presentation/cancel_order_screen.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/ratings/data/ratings_repository.dart';
import 'package:jazlah/features/ratings/presentation/ratings_providers.dart';
import 'package:jazlah/features/ratings/presentation/reviews_section.dart';
import 'package:jazlah/features/stories/data/stories_repository.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';
import 'package:jazlah/features/stories/presentation/story_post_screens.dart';
import 'package:jazlah/features/support/presentation/support_screen.dart';
import 'package:jazlah/features/wallet/presentation/wallet_screen.dart';

import '../helpers/order_fakes.dart';

const Set<Feature> _all = {
  Feature.wallet,
  Feature.cancellation,
  Feature.complaints,
  Feature.charity,
  Feature.loyalty,
  Feature.content,
  Feature.ratings,
  Feature.vendorStories,
};

const Map<String, dynamic> _support = {
  'support': {'whatsapp': '+966 50 000 0004', 'phone': '+966112345678'},
};

typedef _Case = ({String name, FutureOr<Widget> Function(MockCharityRepository) screen, String status});

final List<_Case> _cases = [
  (name: 'wallet', screen: (_) => const WalletScreen(), status: OrderStatus.confirmed),
  (name: 'order detail', screen: (_) => const OrderDetailScreen(id: 'o-1'), status: OrderStatus.confirmed),
  // Opens the rating sheet by itself (ratings on, not rated yet).
  (name: 'order detail delivered', screen: (_) => const OrderDetailScreen(id: 'o-1'), status: OrderStatus.delivered),
  (name: 'cancel', screen: (_) => const CancelOrderScreen(id: 'o-1'), status: OrderStatus.confirmed),
  (name: 'new complaint', screen: (_) => const NewComplaintScreen(orderId: 'o-1'), status: OrderStatus.delivered),
  (name: 'complaints', screen: (_) => const ComplaintsScreen(), status: OrderStatus.delivered),
  (name: 'complaint', screen: (_) => const ComplaintScreen(id: 'c-1987'), status: OrderStatus.delivered),
  (name: 'support', screen: (_) => const SupportScreen(orderNumber: '10482'), status: OrderStatus.confirmed),
  (name: 'charity', screen: (_) => const CharityScreen(), status: OrderStatus.confirmed),
  (name: 'charity choose', screen: (_) => const CharityChooseScreen(), status: OrderStatus.confirmed),
  (
    name: 'charity intention',
    screen: (r) async => CharityIntentionScreen(choice: CharityChoice((await r.openSacrifices()).first, 2)),
    status: OrderStatus.confirmed,
  ),
  (
    name: 'charity done',
    screen: (r) async => CharityDoneScreen(
      contribution: (await r.contribute(
        sacrificeId: 's-124',
        shares: 2,
        intention: CharityIntention.onBehalf,
        onBehalfOf: 'عبدالله بن محمد بن عبدالعزيز المطيري',
      )).contribution,
    ),
    status: OrderStatus.confirmed,
  ),
  (name: 'my charity', screen: (_) => const MyCharityScreen(), status: OrderStatus.confirmed),
  (name: 'story capture', screen: (_) => const StoryCaptureScreen(orderId: 'o-1'), status: OrderStatus.delivered),
  (
    name: 'story posted',
    screen: (_) =>
        const StoryPostedScreen(posted: (path: '/nowhere/a.jpg', isVideo: false, published: false, points: 50)),
    status: OrderStatus.delivered,
  ),
  (name: 'points', screen: (_) => const PointsScreen(), status: OrderStatus.confirmed),
  (name: 'points history', screen: (_) => const PointsHistoryScreen(), status: OrderStatus.confirmed),
  (name: 'faq page', screen: (_) => const ContentPageScreen(slug: PageSlug.faq), status: OrderStatus.confirmed),
  (
    name: 'reviews',
    screen: (_) => const Scaffold(
      body: SingleChildScrollView(
        padding: EdgeInsets.all(16),
        child: Column(
          children: [
            ReviewsLink(of: ReviewsOf.vendor, id: 'v1'),
            ReviewsSection(of: ReviewsOf.product, id: 'p1', top: 24),
          ],
        ),
      ),
    ),
    status: OrderStatus.confirmed,
  ),
];

void main() {
  for (final locale in ['ar', 'en']) {
    for (final scale in [1.0, 1.3]) {
      group('$locale ×$scale', () {
        for (final c in _cases) {
          testWidgets(c.name, (t) async {
            t.platformDispatcher.textScaleFactorTestValue = scale;
            addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
            final charity = MockCharityRepository(now: () => DateTime.utc(2026, 12, 14, 9), delay: Duration.zero);
            final screen = (await t.runAsync(() async => c.screen(charity)))!;
            final handle = t.ensureSemantics();
            await pumpOrderScreen(
              t,
              screen,
              status: c.status,
              flags: _all,
              clientSettings: _support,
              locale: locale,
              overrides: [
                charityRepositoryProvider.overrideWithValue(charity),
                cmsRepositoryProvider.overrideWithValue(MockCmsRepository(delay: Duration.zero)),
                ratingsRepositoryProvider.overrideWithValue(MockRatingsRepository(delay: Duration.zero)),
                storiesRepositoryProvider.overrideWithValue(MockStoriesRepository()),
              ],
            );
            await t.pumpAndSettle();
            await expectLater(t, meetsGuideline(labeledTapTargetGuideline));
            await expectLater(t, meetsGuideline(iOSTapTargetGuideline));
            await expectLater(t, meetsGuideline(androidTapTargetGuideline));
            handle.dispose();
          });
        }
      });
    }
  }
}
