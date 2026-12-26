import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_providers.dart';
import 'package:jazlah/features/chat/chat_entry.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/chat/report/report_sheet.dart';
import 'package:jazlah/features/feed/data/api_feed_repository.dart';
import 'package:jazlah/features/feed/data/feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/location/presentation/location_providers.dart';

/// USE_MOCKS for the feed (a seam for tests).
final feedMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// The mock in mock builds, the API's (#149) otherwise. A new account starts from a fresh mock.
final feedRepositoryProvider = Provider<FeedRepository>((ref) {
  ref.watch(accountDataClearedProvider);
  return ref.watch(feedMocksProvider)
      ? MockFeedRepository()
      : ApiFeedRepository(ref.watch(apiProvider), signedIn: () => ref.read(sessionProvider) == SessionStatus.signedIn);
});

/// "Now" for «منذ …» labels: the mock's own clock, so seeded times (and goldens) don't drift with the wall clock.
final feedClockProvider = Provider<DateTime Function()>((ref) {
  final repo = ref.watch(feedRepositoryProvider);
  return repo is MockFeedRepository ? repo.now : DateTime.now;
});

bool _signedIn(Ref ref) => ref.watch(sessionProvider) == SessionStatus.signedIn;

/// What others' listings and requests depend on: who is signed in (the lists hide users either side blocked) and
/// any block or unblock from the chat (P4M-11).
void _watchViewer(Ref ref) => ref
  ..watch(sessionProvider)
  ..watch(chatBlocksChangedProvider);

/// The user's chosen location, for `near` (distances and «إعلانات قريبة منك»).
GeoPoint? _near(Ref ref) => ref.watch(selectedLocationProvider.select((l) => l?.point));

// No automatic retry anywhere here: the error panel (with its own retry) shows at once.

/// The type chips (with «الكل» in front) and the form pickers.
final FutureProvider<List<FeedType>> feedTypesProvider = FutureProvider.autoDispose<List<FeedType>>(
  (ref) => ref.watch(feedRepositoryProvider).types(),
  retry: (_, _) => null,
);

final FutureProvider<List<String>> feedCitiesProvider = FutureProvider.autoDispose<List<String>>(
  (ref) => ref.watch(feedRepositoryProvider).cities(),
  retry: (_, _) => null,
);

/// The seller status and «إعلاناتي» counts; null for a guest. Refreshed by [invalidateFeedReads].
final FutureProvider<FeedMe?> feedMeProvider = FutureProvider.autoDispose<FeedMe?>(
  (ref) async => _signedIn(ref) ? ref.watch(feedRepositoryProvider).me() : null,
  retry: (_, _) => null,
);

/// The browse filters; [FeedListingFilters.near] left null takes the chosen location.
final NotifierProvider<FeedListingFiltersController, FeedListingFilters> feedListingFiltersProvider =
    NotifierProvider.autoDispose<FeedListingFiltersController, FeedListingFilters>(
      FeedListingFiltersController.new,
    );

class FeedListingFiltersController extends Notifier<FeedListingFilters> {
  @override
  FeedListingFilters build() => const FeedListingFilters();

  FeedListingFilters get filters => state;

  set filters(FeedListingFilters value) => state = value;

  void reset() => state = const FeedListingFilters();
}

/// The filters as sent: the chosen location as `near`, and `nearest` falls back to `newest` without one.
FeedListingFilters _sent(Ref ref, FeedListingFilters f) {
  final near = f.near ?? _near(ref);
  return f.copyWith(near: near, sort: f.sort == FeedSort.nearest && near == null ? FeedSort.newest : f.sort);
}

/// The browse list for [feedListingFiltersProvider], with load more (`PagedFooter`, `LoadMoreListener`).
final AsyncNotifierProvider<FeedListingPages, PagedList<FeedListing>> feedListingsProvider =
    AsyncNotifierProvider.autoDispose<FeedListingPages, PagedList<FeedListing>>(
      FeedListingPages.new,
      retry: (_, _) => null,
    );

class FeedListingPages extends PagedNotifier<FeedListing> {
  late FeedListingFilters _filters;

  /// The first page's `totalCount` («عرض N إعلانًا»); set before the first data.
  int? totalCount;

  @override
  Future<PagedList<FeedListing>> build() {
    _watchViewer(ref);
    _filters = _sent(ref, ref.watch(feedListingFiltersProvider));
    return super.build();
  }

  @override
  Future<CatalogPage<FeedListing>> fetch(String? cursor) async {
    final page = await ref.read(feedRepositoryProvider).listings(_filters, cursor: cursor);
    if (cursor == null) totalCount = page.totalCount;
    return page;
  }

  @override
  String idOf(FeedListing item) => item.id;
}

/// «إعلانات قريبة منك»: the 3 nearest to the chosen location, else the 3 newest.
final FutureProvider<List<FeedListing>> feedNearbyProvider = FutureProvider.autoDispose<List<FeedListing>>(
  (ref) async {
    _watchViewer(ref);
    final near = _near(ref);
    final page = await ref
        .watch(feedRepositoryProvider)
        .listings(FeedListingFilters(near: near, sort: near == null ? FeedSort.newest : FeedSort.nearest), limit: 3);
    return page.items;
  },
  retry: (_, _) => null,
);

/// The home screen's «طلبات شراء»: the board's 2 newest.
final FutureProvider<List<FeedBuyRequest>> feedBoardPreviewProvider = FutureProvider.autoDispose<List<FeedBuyRequest>>(
  (ref) async {
    _watchViewer(ref);
    return (await ref.watch(feedRepositoryProvider).buyRequests(near: _near(ref), limit: 2)).items;
  },
  retry: (_, _) => null,
);

/// The «طلبات الشراء» screen, newest first, with load more.
final AsyncNotifierProvider<FeedBuyRequestPages, PagedList<FeedBuyRequest>> feedBuyRequestsProvider =
    AsyncNotifierProvider.autoDispose<FeedBuyRequestPages, PagedList<FeedBuyRequest>>(
      FeedBuyRequestPages.new,
      retry: (_, _) => null,
    );

/// The board's type chip; null is «الكل».
final NotifierProvider<FeedBoardTypeController, String?> feedBoardTypeProvider =
    NotifierProvider.autoDispose<FeedBoardTypeController, String?>(FeedBoardTypeController.new);

class FeedBoardTypeController extends Notifier<String?> {
  @override
  String? build() => null;

  String? get typeId => state;

  set typeId(String? value) => state = value;
}

class FeedBuyRequestPages extends PagedNotifier<FeedBuyRequest> {
  GeoPoint? _point;
  String? _typeId;

  int? totalCount;

  @override
  Future<PagedList<FeedBuyRequest>> build() {
    _watchViewer(ref);
    _point = _near(ref);
    _typeId = ref.watch(feedBoardTypeProvider);
    return super.build();
  }

  @override
  Future<CatalogPage<FeedBuyRequest>> fetch(String? cursor) async {
    final page = await ref.read(feedRepositoryProvider).buyRequests(typeId: _typeId, near: _point, cursor: cursor);
    if (cursor == null) totalCount = page.totalCount;
    return page;
  }

  @override
  String idOf(FeedBuyRequest item) => item.id;
}

/// «إعلاناتي» per tab (`active`, `paused`, `expired`, `removed`), with load more.
final AsyncNotifierProviderFamily<MyFeedListingPages, PagedList<MyFeedListing>, FeedListingStatus>
myFeedListingsProvider = AsyncNotifierProvider.autoDispose
    .family<MyFeedListingPages, PagedList<MyFeedListing>, FeedListingStatus>(
      MyFeedListingPages.new,
      retry: (_, _) => null,
    );

class MyFeedListingPages extends PagedNotifier<MyFeedListing> {
  MyFeedListingPages(this.status);

  final FeedListingStatus status;

  @override
  Future<CatalogPage<MyFeedListing>> fetch(String? cursor) =>
      ref.read(feedRepositoryProvider).myListings(status: status, cursor: cursor);

  @override
  String idOf(MyFeedListing item) => item.listing.id;
}

/// «طلباتي» per tab (`open`, `closed`, `expired`, `removed`), with load more. No counts: the API has none for requests.
final AsyncNotifierProviderFamily<MyFeedBuyRequestPages, PagedList<MyFeedBuyRequest>, FeedBuyRequestStatus>
myFeedBuyRequestsProvider = AsyncNotifierProvider.autoDispose
    .family<MyFeedBuyRequestPages, PagedList<MyFeedBuyRequest>, FeedBuyRequestStatus>(
      MyFeedBuyRequestPages.new,
      retry: (_, _) => null,
    );

class MyFeedBuyRequestPages extends PagedNotifier<MyFeedBuyRequest> {
  MyFeedBuyRequestPages(this.status);

  final FeedBuyRequestStatus status;

  @override
  Future<CatalogPage<MyFeedBuyRequest>> fetch(String? cursor) =>
      ref.read(feedRepositoryProvider).myBuyRequests(status: status, cursor: cursor);

  @override
  String idOf(MyFeedBuyRequest item) => item.request.id;
}

/// One owner listing (the edit form).
final FutureProviderFamily<MyFeedListing, String> myFeedListingProvider = FutureProvider.autoDispose
    .family<MyFeedListing, String>((ref, id) => ref.watch(feedRepositoryProvider).myListing(id), retry: (_, _) => null);

/// The listing detail: the signed-in one, or for a guest the public listing with no phone, `isMine` false and
/// `canChat` while active (the button then sends the guest to sign-in). A listing others can't see fails with
/// `FEED_LISTING_NOT_FOUND`: read [FeedNotFoundReason.of] for the Figma state.
final FutureProviderFamily<FeedListingDetail, String> feedListingDetailProvider = FutureProvider.autoDispose
    .family<FeedListingDetail, String>((ref, id) async {
      _watchViewer(ref);
      final repo = ref.watch(feedRepositoryProvider);
      final near = _near(ref);
      if (_signedIn(ref)) return repo.listingDetail(id, near: near);
      final l = await repo.listing(id, near: near);
      return FeedListingDetail(l, isMine: false, canChat: l.status == FeedListingStatus.active);
    }, retry: (_, _) => null);

/// A buy request, as [feedListingDetailProvider]: for a guest `canRespond` while open (→ sign-in).
final FutureProviderFamily<FeedBuyRequestDetail, String> feedBuyRequestDetailProvider = FutureProvider.autoDispose
    .family<FeedBuyRequestDetail, String>((ref, id) async {
      _watchViewer(ref);
      final repo = ref.watch(feedRepositoryProvider);
      if (_signedIn(ref)) return repo.buyRequestDetail(id);
      final r = await repo.buyRequest(id);
      return FeedBuyRequestDetail(r, isMine: false, canRespond: r.status == FeedBuyRequestStatus.open);
    }, retry: (_, _) => null);

/// After any feed action: every read shows the new state (the action answer = GET rule).
void invalidateFeedReads(WidgetRef ref) => invalidateFeedReadsIn(ProviderScope.containerOf(ref.context, listen: false));

/// [invalidateFeedReads] through a container taken before an await, so it still runs if the widget is gone.
void invalidateFeedReadsIn(ProviderContainer c) => c
  ..invalidate(feedMeProvider)
  ..invalidate(feedListingsProvider)
  ..invalidate(feedNearbyProvider)
  ..invalidate(feedBoardPreviewProvider)
  ..invalidate(feedBuyRequestsProvider)
  ..invalidate(myFeedListingsProvider)
  ..invalidate(myFeedBuyRequestsProvider)
  ..invalidate(myFeedListingProvider)
  ..invalidate(feedListingDetailProvider)
  ..invalidate(feedBuyRequestDetailProvider);

/// Opens (or reopens) the conversation on a feed context: `feed_listing` / `feed_buy_request`.
typedef OpenConversationFn =
    Future<void> Function(
      BuildContext context,
      WidgetRef ref, {
      required String contextType,
      required String contextId,
    });

/// The report sheet; true once a report was sent. `targetType` is `listing` | `buy_request`.
typedef ShowReportFn =
    Future<bool> Function(BuildContext context, WidgetRef ref, {required String targetType, required String targetId});

/// The chat feature's entries (#156); providers so tests can stand in for them.
final feedChatProvider = Provider<OpenConversationFn>((ref) => openConversation);

final feedReportProvider = Provider<ShowReportFn>((ref) => showReportSheet);
