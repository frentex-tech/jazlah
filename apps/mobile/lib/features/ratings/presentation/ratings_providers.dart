import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show FutureProviderFamily;

import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/features/ratings/data/ratings_repository.dart';

final ratingsRepositoryProvider = Provider<RatingsRepository>(
  (ref) => Env.useMocks ? MockRatingsRepository() : ApiRatingsRepository(ref.watch(apiProvider)),
);

/// The order's rating; null while it has none.
final FutureProviderFamily<OrderRating?, String> orderRatingProvider = FutureProvider.autoDispose
    .family<OrderRating?, String>((ref, orderId) {
      ref.watch(accountDataClearedProvider);
      return ref.watch(ratingsRepositoryProvider).forOrder(orderId);
    }, retry: (_, _) => null);

/// The first page of a store's or a product's reviews; the section loads the next pages itself.
final FutureProviderFamily<Reviews, (ReviewsOf, String)> reviewsProvider = FutureProvider.autoDispose
    .family<Reviews, (ReviewsOf, String)>(
      (ref, key) => ref.watch(ratingsRepositoryProvider).reviews(key.$1, key.$2),
      retry: (_, _) => null,
    );

/// The order page opens the rating sheet by itself until the customer closed it twice for that order (on this device).
const maxRatingDismissals = 2;

String _dismissKey(String orderId) => 'rating.dismissed.$orderId';

int ratingDismissals(Prefs prefs, String orderId) => int.tryParse(prefs.getString(_dismissKey(orderId)) ?? '') ?? 0;

Future<void> countRatingDismissal(Prefs prefs, String orderId) =>
    prefs.setString(_dismissKey(orderId), '${ratingDismissals(prefs, orderId) + 1}');
