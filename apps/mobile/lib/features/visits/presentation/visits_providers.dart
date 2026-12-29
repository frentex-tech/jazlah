import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';

import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_providers.dart';
import 'package:jazlah/features/visits/data/api_visits_repository.dart';
import 'package:jazlah/features/visits/data/visits_repository.dart';
import 'package:jazlah/features/visits/domain/visit.dart';

/// USE_MOCKS for farm visits (a seam for tests).
final visitsMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// The mock in mock builds, the API's (VIS-API-1 #166) otherwise; a new one after sign-out.
final visitsRepositoryProvider = Provider<VisitsRepository>((ref) {
  ref.watch(accountDataClearedProvider);
  return ref.watch(visitsMocksProvider) ? MockVisitsRepository() : ApiVisitsRepository(ref.watch(apiProvider));
});

/// Now, for the free-cancel line (a seam for tests and goldens).
final visitsClockProvider = Provider<DateTime Function()>((ref) => DateTime.now);

/// «زيارات المزارع»: the vendors offering visits.
final AsyncNotifierProvider<VisitVendorPages, PagedList<VisitVendor>> visitVendorsProvider =
    AsyncNotifierProvider.autoDispose<VisitVendorPages, PagedList<VisitVendor>>(
      VisitVendorPages.new,
      retry: (_, _) => null,
    );

class VisitVendorPages extends PagedNotifier<VisitVendor> {
  @override
  Future<CatalogPage<VisitVendor>> fetch(String? cursor) => ref.read(visitsRepositoryProvider).vendors(cursor: cursor);

  @override
  String idOf(VisitVendor item) => item.id;
}

/// A vendor's slots for the next two weeks.
final FutureProviderFamily<VisitSlots, String> visitSlotsProvider = FutureProvider.autoDispose
    .family<VisitSlots, String>(
      (ref, vendorId) => ref.watch(visitsRepositoryProvider).slots(vendorId),
      retry: (_, _) => null,
    );

/// The booking screen's vendor card: the vendor from the list, when it is there.
final FutureProviderFamily<VisitVendor?, String> visitVendorProvider = FutureProvider.autoDispose
    .family<VisitVendor?, String>((ref, vendorId) async {
      // shortcut: the first page only (a handful of farms offer visits); a vendor endpoint if the list grows.
      final page = await ref.watch(visitsRepositoryProvider).vendors();
      return page.items.where((v) => v.id == vendorId).firstOrNull;
    }, retry: (_, _) => null);

/// «زياراتي»: upcoming and past.
final AsyncNotifierProviderFamily<MyVisitPages, PagedList<VisitBooking>, VisitsWhen> myVisitsProvider =
    AsyncNotifierProvider.autoDispose.family<MyVisitPages, PagedList<VisitBooking>, VisitsWhen>(
      MyVisitPages.new,
      retry: (_, _) => null,
    );

class MyVisitPages extends PagedNotifier<VisitBooking> {
  MyVisitPages(this.when);

  final VisitsWhen when;

  @override
  Future<CatalogPage<VisitBooking>> fetch(String? cursor) =>
      ref.read(visitsRepositoryProvider).mine(when, cursor: cursor);

  @override
  String idOf(VisitBooking item) => item.id;
}

/// A booking's detail.
final FutureProviderFamily<VisitBooking, String> visitBookingProvider = FutureProvider.autoDispose
    .family<VisitBooking, String>((ref, id) => ref.watch(visitsRepositoryProvider).booking(id), retry: (_, _) => null);

/// After an action: every read that can show the booking, and the slots its seats came from.
void invalidateVisitReads(ProviderContainer c, String bookingId) => c
  ..invalidate(visitBookingProvider(bookingId))
  ..invalidate(myVisitsProvider)
  ..invalidate(visitSlotsProvider);
