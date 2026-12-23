import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/adha/data/adha_repository.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_providers.dart';

/// USE_MOCKS for the Adha season (a seam for tests).
final adhaMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// The mock in mock builds, the API's (ADH-API-1 #131) otherwise.
final adhaRepositoryProvider = Provider<AdhaRepository>(
  (ref) => ref.watch(adhaMocksProvider) ? MockAdhaRepository() : ApiAdhaRepository(ref.watch(apiProvider)),
);

/// How often a watched season is read again; null: once (a seam for widget tests, which fail on a pending timer).
final adhaSeasonEveryProvider = Provider<Duration?>((ref) => const Duration(seconds: 60));

/// The season; null (no request) while `adha` is off, and null when there is none to show. Screens read the error.
/// Read again every minute while watched (an admin may end the season); the last value stays shown meanwhile.
final FutureProvider<AdhaSeason?> adhaSeasonProvider = FutureProvider.autoDispose<AdhaSeason?>((ref) {
  if (!ref.watch(featureOnProvider(Feature.adha))) return null;
  final every = ref.watch(adhaSeasonEveryProvider);
  if (every != null) {
    final t = Timer(every, ref.invalidateSelf);
    ref.onDispose(t.cancel);
  }
  return ref.watch(adhaRepositoryProvider).season();
}, retry: (_, _) => null);

/// Mocks only: whether Adha can be bought now (`adha` on and the season open), as the API decides (contract §1).
Future<bool> adhaOpenNow(Ref ref) async {
  await ref.read(featureFlagsProvider.future);
  if (!ref.read(featureOnProvider(Feature.adha))) return false;
  return (await ref.read(adhaRepositoryProvider).season())?.isOpen ?? false;
}

/// The day picker's query: a vendor, and the product when it is known.
typedef AdhaDaysQuery = ({String vendorId, String? productId});

final FutureProviderFamily<AdhaVendorDays, AdhaDaysQuery> adhaDaysProvider = FutureProvider.autoDispose
    .family<AdhaVendorDays, AdhaDaysQuery>(
      (ref, q) => ref.watch(adhaRepositoryProvider).days(vendorId: q.vendorId, productId: q.productId),
      retry: (_, _) => null,
    );

/// The Adha products list (`orderType` adha).
const ProductQuery adhaProductsQuery = (
  categoryId: null,
  vendorId: null,
  sort: ProductSort.popular,
  orderType: 'adha',
  dishId: null,
);

/// The landing's offers; empty while `adha` is off.
// shortcut: the first 50 only (a season has a handful of offers); page with productPagesProvider if that grows.
final FutureProvider<List<ProductCard>> adhaProductsProvider = FutureProvider.autoDispose<List<ProductCard>>(
  (ref) async => ref.watch(featureOnProvider(Feature.adha))
      ? (await ref.watch(catalogRepositoryProvider).products(adhaProductsQuery, limit: 50)).items
      : const [],
  retry: (_, _) => null,
);

/// The entry points (banner, Services tile) show: `adha` on and a season to show; false while first loading or
/// failed (a minute's re-read keeps the last season).
final adhaVisibleProvider = Provider<bool>((ref) {
  final s = ref.watch(adhaSeasonProvider);
  return !s.hasError && s.value != null;
});
