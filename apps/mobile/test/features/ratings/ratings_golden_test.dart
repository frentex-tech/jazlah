import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/ratings/data/ratings_repository.dart';
import 'package:jazlah/features/ratings/presentation/ratings_providers.dart';
import 'package:jazlah/features/ratings/presentation/reviews_section.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/order_fakes.dart';
import '../../helpers/pump_screen.dart';

/// Fixed dates, so the goldens don't change with the day they run.
class _Fixed extends MockRatingsRepository {
  _Fixed() : super(delay: Duration.zero);

  @override
  Future<Reviews> reviews(ReviewsOf of, String id, {String? cursor}) async => (
    average: 4.7,
    count: 3,
    items: <Review>[
      (id: 'a', author: 'محمد', stars: 5, comment: 'اللحم طازج والتوصيل بالوقت', at: DateTime.utc(2026, 12, 18, 9)),
      (id: 'b', author: 'سارة', stars: 5, comment: 'التقطيع ممتاز', at: DateTime.utc(2026, 12, 10, 9)),
      (id: 'c', author: 'فهد', stars: 4, comment: null, at: DateTime.utc(2026, 12, 2, 9)),
    ],
    nextCursor: 'more',
  );
}

void main() {
  setUpAll(loadGoldenFonts);

  for (final lang in ['ar', 'en']) {
    testWidgets(
      'rating sheet over a delivered order ($lang)',
      // Text rasterises differently per OS: the goldens are made and checked on Linux (CI).
      skip: !Platform.isLinux,
      (t) async {
        await pumpOrderScreen(
          t,
          const OrderDetailScreen(id: 'o-1'),
          status: OrderStatus.delivered,
          flags: const {Feature.ratings, Feature.loyalty},
          overrides: [ratingsRepositoryProvider.overrideWithValue(_Fixed())],
          locale: lang,
        );
        await t.pumpAndSettle();
        final order = lang == 'ar' ? 'الطلب' : 'Order';
        await t.tap(find.bySemanticsLabel('$order ${lang == 'ar' ? '4 من 5' : '4 of 5'}'));
        await t.pumpAndSettle();
        // The sheet alone: the page under the 55% scrim blends a few edge pixels differently on arm64 and amd64.
        await expectLater(find.byType(JBottomSheet), matchesGoldenFile('goldens/rating_sheet_$lang.png'));
      },
    );

    testWidgets("a delivered order's three footer buttons on a 360dp phone ($lang)", skip: !Platform.isLinux, (
      t,
    ) async {
      await deliveredAt360(t, locale: lang);
      // Captures the whole page (its repaint boundary); it has no photos.
      final footer = find.ancestor(
        of: find.widgetWithText(JButton, lang == 'ar' ? 'قيّم طلبك' : 'Rate your order'),
        matching: find.byWidgetPredicate((w) => w.runtimeType.toString() == '_Footer'),
      );
      await expectLater(footer, matchesGoldenFile('goldens/order_footer_360_$lang.png'));
    });

    testWidgets('reviews ($lang)', skip: !Platform.isLinux, (t) async {
      await t.pumpScreen(
        const Scaffold(
          body: SafeArea(
            child: SingleChildScrollView(
              padding: EdgeInsets.all(16),
              child: Column(
                children: [
                  ReviewsLink(of: ReviewsOf.vendor, id: 'v1'),
                  ReviewsSection(of: ReviewsOf.product, id: 'p1', top: 24),
                ],
              ),
            ),
          ),
        ),
        overrides: [ratingsRepositoryProvider.overrideWithValue(_Fixed())],
        flags: const {Feature.ratings},
        prefs: {'locale': lang},
      );
      await t.pumpAndSettle();
      await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/reviews_$lang.png'));
    });
  }
}
