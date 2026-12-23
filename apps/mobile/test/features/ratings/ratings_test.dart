import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazla_api/jazla_api.dart' show JazlaApi;
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/catalog/data/catalog_repository.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/ratings/data/ratings_repository.dart';
import 'package:jazlah/features/ratings/presentation/rating_sheet.dart';
import 'package:jazlah/features/ratings/presentation/ratings_providers.dart';
import 'package:jazlah/features/ratings/presentation/reviews_section.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/order_fakes.dart';
import '../../helpers/pump_screen.dart';

const Set<Feature> _on = {Feature.ratings};
const _title = 'كيف كان طلبك؟';
const _button = 'قيّم طلبك';

Future<void> _settle(WidgetTester t) async {
  for (var i = 0; i < 4; i++) {
    await t.pump(const Duration(milliseconds: 250));
  }
}

class _Refusing extends MockRatingsRepository {
  _Refusing(this.code) : super(delay: Duration.zero);

  final String code;

  @override
  Future<void> rate(String orderId, OrderRating rating) async => throw ApiError(code: code);
}

/// Two pages of one review each.
class _Paged extends MockRatingsRepository {
  _Paged() : super(delay: Duration.zero);

  @override
  Future<Reviews> reviews(ReviewsOf of, String id, {String? cursor}) async => (
    average: 4.5,
    count: 2,
    items: <Review>[
      if (cursor == null)
        (id: 'a', author: 'نورة', stars: 5, comment: 'ممتاز', at: DateTime.utc(2026, 12))
      else
        (id: 'b', author: 'سالم', stars: 4, comment: null, at: DateTime.utc(2026, 11, 20)),
    ],
    nextCursor: cursor == null ? 'c2' : null,
  );
}

void main() {
  late MockRatingsRepository ratings;

  List<dynamic> overrides([MockRatingsRepository? repo]) {
    ratings = repo ?? MockRatingsRepository(delay: Duration.zero);
    return [ratingsRepositoryProvider.overrideWithValue(ratings)];
  }

  group('ApiRatingsRepository', () {
    late FakeHttp http;
    ApiRatingsRepository repo(Object? Function(RequestOptions) answer) {
      http = FakeHttp(answer);
      return ApiRatingsRepository(
        JazlaApi(dio: Dio(BaseOptions(baseUrl: 'http://api.test'))..httpClientAdapter = http),
      );
    }

    test('an unrated order (NOT_FOUND) is null; a rated one maps', () async {
      expect(await repo((_) => apiError(404, 'NOT_FOUND')).forOrder('o-1'), isNull);
      final r = await repo(
        (_) => {
          'id': 'r1',
          'orderId': 'o-1',
          'orderStars': 5,
          'vendorStars': 4,
          'deliveryStars': null,
          'comment': 'جيد',
          'createdAt': '2026-12-01T10:00:00.000Z',
        },
      ).forOrder('o-1');
      expect(r, (order: 5, vendor: 4, delivery: null, comment: 'جيد'));
      expect(http.to('/v1/customer/orders/o-1/rating'), hasLength(1));
    });

    test('rate sends the stars and the trimmed comment; a blank comment is left out', () async {
      final api = repo(
        (_) => {
          'id': 'r1',
          'orderId': 'o-1',
          'orderStars': 5,
          'vendorStars': 4,
          'deliveryStars': 3,
          'comment': 'طازج',
          'createdAt': '2026-12-01T10:00:00.000Z',
        },
      );
      await api.rate('o-1', (order: 5, vendor: 4, delivery: 3, comment: '  طازج  '));
      await api.rate('o-2', (order: 2, vendor: 2, delivery: null, comment: '   '));
      final first = jsonBody(http.to('/v1/customer/orders/o-1/rating').single);
      expect(first, containsPair('orderStars', 5));
      expect(first, containsPair('vendorStars', 4));
      expect(first, containsPair('deliveryStars', 3));
      expect(first, containsPair('comment', 'طازج'));
      final second = jsonBody(http.to('/v1/customer/orders/o-2/rating').single);
      expect(second['comment'], isNull);
      expect(second['deliveryStars'], isNull);
    });

    test('a second rating is RATING_ALREADY_EXISTS', () async {
      final api = repo((_) => apiError(409, 'RATING_ALREADY_EXISTS'));
      await expectLater(
        api.rate('o-1', (order: 5, vendor: 5, delivery: null, comment: null)),
        throwsA(isA<ApiError>().having((e) => e.code, 'code', 'RATING_ALREADY_EXISTS')),
      );
    });

    test('reviews: the summary, and a hidden comment as null', () async {
      final api = repo(
        (r) => {
          'summary': {'ratingAvg': 4.5, 'ratingCount': 12},
          'items': [
            {'id': 'a', 'authorName': 'نورة', 'stars': 5, 'comment': null, 'createdAt': '2026-12-01T10:00:00.000Z'},
          ],
          'nextCursor': 'next',
        },
      );
      final v = await api.reviews(ReviewsOf.vendor, 'v1');
      expect((v.average, v.count, v.nextCursor), (4.5, 12, 'next'));
      expect(v.items.single.comment, isNull);
      expect(http.to('/v1/public/vendors/v1/reviews'), hasLength(1));
      await api.reviews(ReviewsOf.product, 'p1', cursor: 'next');
      expect(http.to('/v1/public/products/p1/reviews').single.queryParameters['cursor'], 'next');
    });
  });

  group('order page', () {
    testWidgets('flag off: no prompt and no button (build 4)', (t) async {
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.delivered,
        overrides: overrides(),
      );
      expect(find.text(_title), findsNothing);
      expect(find.text(_button), findsNothing);
    });

    testWidgets('not before the order is received', (t) async {
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.outForDelivery,
        flags: _on,
        overrides: overrides(),
      );
      expect(find.text(_title), findsNothing);
      expect(find.text(_button), findsNothing);
    });

    testWidgets('opens by itself; order and store stars are needed; rated, it thanks and goes', (t) async {
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.delivered,
        flags: _on,
        overrides: overrides(),
      );
      expect(find.text(_title), findsOneWidget);
      expect(find.text('التوصيل'), findsOneWidget);

      await t.tap(find.text('إرسال التقييم'));
      await _settle(t);
      expect(ratings.rated, isEmpty);

      await t.tap(find.bySemanticsLabel('الطلب 5 من 5'));
      await t.tap(find.bySemanticsLabel('المتجر 4 من 5'));
      await t.tap(find.bySemanticsLabel('التوصيل 3 من 5'));
      await t.enterText(find.byType(EditableText), 'ممتاز');
      await t.pump();
      await t.tap(find.text('إرسال التقييم'));
      await _settle(t);

      expect(ratings.rated['o-1'], (order: 5, vendor: 4, delivery: 3, comment: 'ممتاز'));
      expect(find.text(_title), findsNothing);
      expect(find.text('شكرًا لتقييمك'), findsOneWidget);
      expect(find.text(_button), findsNothing);
    });

    testWidgets('closed twice, it stops opening by itself; the button stays', (t) async {
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.delivered,
        flags: _on,
        overrides: overrides(),
      );
      for (var i = 0; i < 2; i++) {
        expect(find.text(_title), findsOneWidget, reason: 'visit ${i + 1}');
        await t.tapAt(const Offset(195, 30)); // the scrim
        await _settle(t);
        expect(find.text(_title), findsNothing);
        GoRouter.of(t.element(find.byType(OrderDetailScreen))).pop();
        await _settle(t);
        await t.tap(find.text('root'));
        await _settle(t);
      }
      expect(find.text(_title), findsNothing);
      await t.tap(find.text(_button));
      await _settle(t);
      expect(find.text(_title), findsOneWidget);
    });

    testWidgets('RATING_ORDER_NOT_RECEIVED closes it and says so', (t) async {
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.delivered,
        flags: _on,
        overrides: overrides(_Refusing('RATING_ORDER_NOT_RECEIVED')),
      );
      await t.tap(find.bySemanticsLabel('الطلب 5 من 5'));
      await t.tap(find.bySemanticsLabel('المتجر 5 من 5'));
      await t.pump();
      await t.tap(find.text('إرسال التقييم'));
      await _settle(t);
      expect(find.text(_title), findsNothing);
      expect(find.text('يمكنك تقييم الطلب بعد استلامه.'), findsOneWidget);
    });

    testWidgets('with loyalty on it shows the rating points', (t) async {
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.delivered,
        flags: {..._on, Feature.loyalty},
        overrides: overrides(),
      );
      expect(find.text('+20 نقطة عند التقييم'), findsOneWidget);
    });
  });

  testWidgets('a pickup order has no delivery stars', (t) async {
    await t.pumpScreen(
      const Material(
        child: Column(children: [RatingForm(orderId: 'o-1', delivery: false)]),
      ),
      overrides: overrides(),
      flags: _on,
    );
    expect(find.text('المتجر'), findsOneWidget);
    expect(find.text('التوصيل'), findsNothing);
  });

  group('reviews', () {
    Widget page(Widget child) => Material(child: SingleChildScrollView(child: child));

    testWidgets('nothing while the flag is off', (t) async {
      await t.pumpScreen(
        page(const ReviewsSection(of: ReviewsOf.product, id: 'p1')),
        overrides: overrides(),
      );
      await _settle(t);
      expect(find.text('التقييمات'), findsNothing);
    });

    testWidgets('the summary and the reviews; a hidden comment shows the stars only; more on demand', (t) async {
      await t.pumpScreen(
        page(const ReviewsSection(of: ReviewsOf.product, id: 'p1')),
        overrides: overrides(_Paged()),
        flags: _on,
      );
      await _settle(t);
      expect(find.text('التقييمات'), findsOneWidget);
      expect(find.text('4.5 (2 تقييم)'), findsOneWidget);
      expect(find.text('نورة'), findsOneWidget);
      expect(find.text('ممتاز'), findsOneWidget);
      await t.tap(find.text('عرض المزيد'));
      await _settle(t);
      expect(find.text('سالم'), findsOneWidget);
      expect(find.bySemanticsLabel('4 من 5'), findsOneWidget);
      expect(find.text('عرض المزيد'), findsNothing);
    });

    testWidgets("the store's line opens its reviews", (t) async {
      await t.pumpScreen(
        page(const ReviewsLink(of: ReviewsOf.vendor, id: 'v1')),
        overrides: overrides(),
        flags: _on,
      );
      await _settle(t);
      expect(find.text('محمد'), findsNothing);
      await t.tap(find.text('التقييمات'));
      await _settle(t);
      expect(find.text('محمد'), findsOneWidget);
      expect(find.text('فهد'), findsOneWidget);
    });
  });

  test('stars on product cards and the store: shown from the first rating, hidden while off or none', () async {
    final catalog = ApiCatalogRepository(
      JazlaApi(
        dio: Dio(BaseOptions(baseUrl: 'http://api.test'))
          ..httpClientAdapter = FakeHttp(
            (r) => switch (r.path) {
              '/v1/public/vendors/v1' => {...vendorJson('v1', 'ملحمة النخبة'), 'ratingAvg': 4.6, 'ratingCount': 31},
              '/v1/public/vendors/v2' => {...vendorJson('v2', 'جزلة'), 'ratingAvg': null, 'ratingCount': 0},
              '/v1/public/products' => {
                'items': [
                  {...cardJson('p1', 'ريب آي'), 'ratingAvg': 4.8, 'ratingCount': 12},
                  {...cardJson('p2', 'كباب'), 'ratingAvg': null, 'ratingCount': null},
                ],
                'nextCursor': null,
              },
              _ => null,
            },
          ),
      ),
    );
    final v1 = await catalog.store('v1');
    expect((v1.rating, v1.ratingCount), (4.6, 31));
    expect((await catalog.store('v2')).rating, isNull);
    final cards = (await catalog.products((
      categoryId: null,
      vendorId: null,
      sort: ProductSort.popular,
      orderType: null,
      dishId: null,
    ))).items;
    expect([for (final c in cards) c.rating], [4.8, null]);
  });
}
