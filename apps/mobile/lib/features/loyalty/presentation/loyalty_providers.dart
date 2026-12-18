import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show FutureProviderFamily;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/checkout/presentation/checkout_providers.dart';
import 'package:jazlah/features/loyalty/data/loyalty_repository.dart';
import 'package:jazlah/features/loyalty/domain/points.dart';

/// The API's points, or the mock's next to the mock order server (USE_MOCKS).
final loyaltyRepositoryProvider = Provider<LoyaltyRepository>((ref) {
  final orders = ref.watch(orderRepositoryProvider);
  return orders is MockOrderRepository ? MockLoyaltyRepository() : ApiLoyaltyRepository(ref.watch(apiProvider));
});

final FutureProvider<PointsSummary> pointsProvider = FutureProvider.autoDispose<PointsSummary>((ref) {
  ref.watch(accountDataClearedProvider);
  return ref.watch(loyaltyRepositoryProvider).summary();
}, retry: (_, _) => null);

final FutureProviderFamily<PointsPage, String?> pointsPageProvider = FutureProvider.autoDispose
    .family<PointsPage, String?>((ref, cursor) {
      ref.watch(accountDataClearedProvider);
      return ref.watch(loyaltyRepositoryProvider).history(cursor: cursor);
    }, retry: (_, _) => null);
