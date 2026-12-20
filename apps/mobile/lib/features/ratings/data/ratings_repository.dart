import 'package:jazla_api/jazla_api.dart';

import 'package:jazlah/core/errors/api_error.dart';

/// A rating sent for an order (RAT-API-1): 1 to 5 stars each; `delivery` is left out for pickup.
typedef OrderRating = ({int order, int vendor, int? delivery, String? comment});

/// One public review: the first name on the order, the stars, and the comment (null when none or hidden).
typedef Review = ({String id, String author, int stars, String? comment, DateTime at});

/// A page of reviews with the summary of all of them (`average` null before the first rating).
typedef Reviews = ({double? average, int count, List<Review> items, String? nextCursor});

/// The two lists of reviews: a store's (its store stars) and a product's (the order stars of the orders it was in).
enum ReviewsOf { vendor, product }

/// Ratings (RAT-API-1 #158), behind the `ratings` flag: rating an order, and the public reviews.
abstract interface class RatingsRepository {
  /// The order's rating, or null when it has none yet.
  Future<OrderRating?> forOrder(String orderId);

  /// RATING_ALREADY_EXISTS for a second one, RATING_ORDER_NOT_RECEIVED before delivery or pickup.
  Future<void> rate(String orderId, OrderRating rating);

  Future<Reviews> reviews(ReviewsOf of, String id, {String? cursor});
}

class ApiRatingsRepository implements RatingsRepository {
  ApiRatingsRepository(JazlaApi api) : _customer = api.getCustomerRatingsApi(), _public = api.getPublicReviewsApi();

  final CustomerRatingsApi _customer;
  final PublicReviewsApi _public;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  @override
  Future<OrderRating?> forOrder(String orderId) async {
    try {
      final r = (await _customer.customerGetOrderRating(id: orderId)).data!;
      return (order: r.orderStars, vendor: r.vendorStars, delivery: r.deliveryStars, comment: r.comment);
    } on Object catch (e) {
      final error = ApiError.from(e);
      if (error.code == 'NOT_FOUND') return null;
      throw error;
    }
  }

  @override
  Future<void> rate(String orderId, OrderRating rating) => _call(
    () => _customer.customerRateOrder(
      id: orderId,
      createRatingDto: CreateRatingDto(
        orderStars: rating.order,
        vendorStars: rating.vendor,
        deliveryStars: rating.delivery,
        comment: switch (rating.comment?.trim()) {
          final c? when c.isNotEmpty => c,
          _ => null,
        },
      ),
    ),
  );

  @override
  Future<Reviews> reviews(ReviewsOf of, String id, {String? cursor}) => _call(() async {
    final page = (await switch (of) {
      ReviewsOf.vendor => _public.publicListVendorReviews(id: id, cursor: cursor),
      ReviewsOf.product => _public.publicListProductReviews(id: id, cursor: cursor),
    }).data!;
    return (
      average: page.summary.ratingAvg?.toDouble(),
      count: page.summary.ratingCount,
      items: [
        for (final r in page.items)
          (id: r.id, author: r.authorName, stars: r.stars, comment: r.comment, at: r.createdAt.toUtc()),
      ],
      nextCursor: page.nextCursor,
    );
  });
}

/// In memory (USE_MOCKS and tests): every order is unrated until rated here; each store and product has the same
/// three reviews, one with its comment hidden.
class MockRatingsRepository implements RatingsRepository {
  MockRatingsRepository({this.delay = const Duration(milliseconds: 300)});

  final Duration delay;
  final Map<String, OrderRating> rated = {};

  Future<void> _wait() => delay > Duration.zero ? Future<void>.delayed(delay) : Future.value();

  @override
  Future<OrderRating?> forOrder(String orderId) async {
    await _wait();
    return rated[orderId];
  }

  @override
  Future<void> rate(String orderId, OrderRating rating) async {
    await _wait();
    if (rated.containsKey(orderId)) throw const ApiError(code: 'RATING_ALREADY_EXISTS');
    rated[orderId] = rating;
  }

  @override
  Future<Reviews> reviews(ReviewsOf of, String id, {String? cursor}) async {
    await _wait();
    final now = DateTime.now().toUtc();
    return (
      average: 4.7,
      count: 3,
      items: <Review>[
        (
          id: 'r1',
          author: 'محمد',
          stars: 5,
          comment: 'اللحم طازج والتوصيل بالوقت',
          at: now.subtract(const Duration(days: 1)),
        ),
        (id: 'r2', author: 'سارة', stars: 5, comment: 'التقطيع ممتاز', at: now.subtract(const Duration(days: 4))),
        (id: 'r3', author: 'فهد', stars: 4, comment: null, at: now.subtract(const Duration(days: 9))),
      ],
      nextCursor: null,
    );
  }
}
