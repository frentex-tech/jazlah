import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show FutureProviderFamily;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/features/occasions/data/occasions_repository.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/product/domain/product.dart';

/// USE_MOCKS for occasions (a seam for tests).
final occasionsMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// The mock in mock builds, the API's (OCC-API #121/#122) otherwise.
final occasionsRepositoryProvider = Provider<OccasionsRepository>((ref) {
  ref.watch(accountDataClearedProvider);
  return ref.watch(occasionsMocksProvider) ? MockOccasionsRepository() : ApiOccasionsRepository();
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

/// «مناسباتي»: the first page, newest first.
final FutureProvider<OccasionPage> occasionsListProvider = FutureProvider.autoDispose<OccasionPage>(
  (ref) => ref.watch(occasionsRepositoryProvider).list(),
  retry: (_, _) => null,
);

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
