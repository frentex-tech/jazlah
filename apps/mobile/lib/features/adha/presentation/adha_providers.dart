import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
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
  (ref) => ref.watch(adhaMocksProvider) ? MockAdhaRepository() : ApiAdhaRepository(),
);

/// The season; null (no request) while `adha` is off, and null when there is none to show. Screens read the error.
final FutureProvider<AdhaSeason?> adhaSeasonProvider = FutureProvider.autoDispose<AdhaSeason?>(
  (ref) => ref.watch(featureOnProvider(Feature.adha)) ? ref.watch(adhaRepositoryProvider).season() : null,
  retry: (_, _) => null,
);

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

/// The entry points (banner, Services tile) show: `adha` on and a season to show; false while loading or failed.
final adhaVisibleProvider = Provider<bool>(
  (ref) => switch (ref.watch(adhaSeasonProvider)) {
    AsyncData(:final value) => value != null,
    _ => false,
  },
);
