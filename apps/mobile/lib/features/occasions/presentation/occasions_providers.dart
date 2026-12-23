import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show FutureProviderFamily;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_providers.dart';
import 'package:jazlah/features/occasions/data/occasions_repository.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/product/domain/product.dart';

/// USE_MOCKS for occasions (a seam for tests).
final occasionsMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// The mock in mock builds, the API's (OCC-API #121/#122) otherwise.
final occasionsRepositoryProvider = Provider<OccasionsRepository>((ref) {
  ref.watch(accountDataClearedProvider);
  return ref.watch(occasionsMocksProvider) ? MockOccasionsRepository() : ApiOccasionsRepository(ref.watch(apiProvider));
});

/// Wizard step 1: the type cards.
final FutureProvider<List<OccasionType>> occasionTypesProvider = FutureProvider.autoDispose<List<OccasionType>>(
  (ref) => ref.watch(occasionsRepositoryProvider).types(),
  retry: (_, _) => null,
);

/// Wizard step 2: the animal chips (with their sizes, cuts and cook options).
final FutureProvider<List<ProductDetail>> occasionProductsProvider = FutureProvider.autoDispose<List<ProductDetail>>(
  (ref) => ref.watch(occasionsRepositoryProvider).products(),
  retry: (_, _) => null,
);

/// «مناسباتي», newest first, paged on scroll; invalidating it starts over at the first page.
final AsyncNotifierProvider<OccasionPages, PagedList<OccasionSummary>> occasionsListProvider =
    AsyncNotifierProvider.autoDispose<OccasionPages, PagedList<OccasionSummary>>(
      OccasionPages.new,
      retry: (_, _) => null,
    );

class OccasionPages extends PagedNotifier<OccasionSummary> {
  @override
  Future<PagedList<OccasionSummary>> build() {
    ref.watch(occasionsRepositoryProvider); // a new repository (account cleared) starts over
    return super.build();
  }

  @override
  Future<CatalogPage<OccasionSummary>> fetch(String? cursor) async {
    final page = await ref.read(occasionsRepositoryProvider).list(cursor: cursor);
    return CatalogPage(page.items, page.nextCursor);
  }

  @override
  String idOf(OccasionSummary item) => item.id;
}

final FutureProviderFamily<OccasionDetail, String> occasionDetailProvider = FutureProvider.autoDispose
    .family<OccasionDetail, String>(
      (ref, id) => ref.watch(occasionsRepositoryProvider).detail(id),
      retry: (_, _) => null,
    );

/// The days and windows for one fulfilment; `addressId` is required for delivery.
typedef AvailabilityQuery = ({OccasionFulfilment fulfilment, String? addressId});

final FutureProviderFamily<Availability, AvailabilityQuery> availabilityProvider = FutureProvider.autoDispose
    .family<Availability, AvailabilityQuery>(
      (ref, q) => ref.watch(occasionsRepositoryProvider).availability(fulfilment: q.fulfilment, addressId: q.addressId),
      retry: (_, _) => null,
    );
