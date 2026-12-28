import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show FutureProviderFamily;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/features/animals/data/animals_repository.dart';
import 'package:jazlah/features/animals/domain/animal.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_providers.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/occasions/presentation/occasions_providers.dart';
import 'package:jazlah/features/product/domain/product.dart' show Fulfilment;

/// USE_MOCKS for the animals (a seam for tests).
final animalsMocksProvider = Provider<bool>((ref) => Env.useMocks);

final animalsRepositoryProvider = Provider<AnimalsRepository>((ref) {
  ref.watch(accountDataClearedProvider);
  return ref.watch(animalsMocksProvider) ? MockAnimalsRepository() : ApiAnimalsRepository(ref.watch(apiProvider));
});

/// «مواشيّ», newest first, paged on scroll; invalidating it starts over at the first page.
final AsyncNotifierProvider<AnimalPages, PagedList<Animal>> animalsListProvider =
    AsyncNotifierProvider.autoDispose<AnimalPages, PagedList<Animal>>(AnimalPages.new, retry: (_, _) => null);

class AnimalPages extends PagedNotifier<Animal> {
  @override
  Future<PagedList<Animal>> build() {
    ref.watch(animalsRepositoryProvider); // a new repository (account cleared) starts over
    return super.build();
  }

  @override
  Future<CatalogPage<Animal>> fetch(String? cursor) => ref.read(animalsRepositoryProvider).list(cursor: cursor);

  @override
  String idOf(Animal item) => item.id;
}

final FutureProviderFamily<Animal, String> animalProvider = FutureProvider.autoDispose.family<Animal, String>(
  (ref, id) => ref.watch(animalsRepositoryProvider).get(id),
  retry: (_, _) => null,
);

/// `addressId` is required for delivery.
typedef AnimalDaysQuery = ({String id, Fulfilment method, String? addressId});

final FutureProviderFamily<List<CheckoutDay>, AnimalDaysQuery> animalDaysProvider = FutureProvider.autoDispose
    .family<List<CheckoutDay>, AnimalDaysQuery>(
      (ref, q) => ref.watch(animalsRepositoryProvider).days(q.id, method: q.method, addressId: q.addressId),
      retry: (_, _) => null,
    );

final FutureProviderFamily<AnimalOptions, String> animalOptionsProvider = FutureProvider.autoDispose
    .family<AnimalOptions, String>(
      (ref, id) => ref.watch(animalsRepositoryProvider).options(id),
      retry: (_, _) => null,
    );

final FutureProviderFamily<AnimalQuote, (String, AnimalSchedule)> animalQuoteProvider = FutureProvider.autoDispose
    .family<AnimalQuote, (String, AnimalSchedule)>(
      (ref, q) => ref.watch(animalsRepositoryProvider).quote(q.$1, q.$2),
      retry: (_, _) => null,
    );

/// The occasion requests an animal can be linked to: the ones still waiting for a price (animals.md §4.4).
final FutureProvider<List<OccasionSummary>> linkableOccasionsProvider =
    FutureProvider.autoDispose<List<OccasionSummary>>((ref) async {
      final repo = ref.watch(occasionsRepositoryProvider);
      final found = <OccasionSummary>[];
      String? cursor;
      // shortcut: the newest 10 pages; ask the API for a status filter if a customer ever has more requests.
      for (var i = 0; i < 10; i++) {
        final page = await repo.list(cursor: cursor);
        found.addAll(page.items.where((o) => o.status == OccasionStatus.needsQuote));
        cursor = page.nextCursor;
        if (cursor == null) break;
      }
      return found;
    }, retry: (_, _) => null);
