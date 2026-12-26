import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/features/feed/data/feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';

const _contractListing = '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21';
const _contractRequest = 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01';

Matcher _apiError(String code) => isA<ApiError>().having((e) => e.code, 'code', code);

void main() {
  late DateTime clock;
  MockFeedRepository repo({FeedSellerStatus status = FeedSellerStatus.approved}) =>
      MockFeedRepository(sellerStatus: status, now: () => clock, delay: Duration.zero);

  setUp(() => clock = DateTime.utc(2026, 12, 25, 12));

  const draft = FeedListingDraft(
    typeId: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
    title: 'برسيم حجازي درجة أولى',
    quantity: 120,
    unit: FeedUnit.bale,
    unitWeightKg: 20,
    priceHalalasPerUnit: 3800,
    city: 'الخرج',
    location: GeoPoint(24.1556, 47.3346),
    imageMediaIds: ['m-1'],
  );

  test('the contract listing: price per kg, rounded public location, allowedActions', () async {
    final r = repo();
    final l = await r.listing(_contractListing, near: const GeoPoint(24.7136, 46.6753));
    expect(l.pricePerKgHalalas, 190);
    expect(l.location, const GeoPoint(24.16, 47.33));
    expect(l.distanceKm, isNotNull);
    expect(l.seller.phone, isNull);
    final mine = await r.myListing(_contractListing);
    expect(mine.listing.location, const GeoPoint(24.1556, 47.3346));
    expect(mine.listing.distanceKm, isNull);
    expect(mine.allowedActions, [
      FeedListingAction.edit,
      FeedListingAction.pause,
      FeedListingAction.renew,
      FeedListingAction.delete,
    ]);
  });

  test('pause, resume, renew, delete: transitions, no-ops and 409s; answers equal the next GET', () async {
    final r = repo();
    final paused = await r.pauseListing(_contractListing);
    expect(paused.listing.status, FeedListingStatus.paused);
    expect(paused.allowedActions, [
      FeedListingAction.edit,
      FeedListingAction.resume,
      FeedListingAction.renew,
      FeedListingAction.delete,
    ]);
    expect((await r.pauseListing(_contractListing)).listing.status, FeedListingStatus.paused); // no-op
    expect((await r.myListing(_contractListing)).listing.status, FeedListingStatus.paused);
    await expectLater(r.listing(_contractListing), throwsA(_apiError(FeedNotFoundReason.listingNotFound)));

    expect((await r.resumeListing(_contractListing)).listing.status, FeedListingStatus.active);
    expect((await r.resumeListing(_contractListing)).listing.status, FeedListingStatus.active); // no-op

    clock = clock.add(const Duration(days: 2));
    final renewed = await r.renewListing(_contractListing);
    expect(renewed.listing.expiresAt, clock.add(const Duration(days: 30)));

    expect((await r.deleteListing(_contractListing)).listing.status, FeedListingStatus.deleted);
    expect((await r.deleteListing(_contractListing)).allowedActions, isEmpty); // no-op
    await expectLater(r.pauseListing(_contractListing), throwsA(_apiError('FEED_LISTING_ACTION_NOT_ALLOWED')));
    await expectLater(r.renewListing(_contractListing), throwsA(_apiError('FEED_LISTING_ACTION_NOT_ALLOWED')));
    final all = await r.myListings();
    expect(all.items.map((l) => l.listing.id), isNot(contains(_contractListing)));
  });

  test('a removed listing allows nothing and 409s every action; the public reason is removed', () async {
    final r = repo();
    final removed = await r.myListing('l-removed-mine');
    expect(removed.allowedActions, isEmpty);
    expect(removed.removedReasonCode, FeedRemovalReason.misleading);
    for (final action in [r.pauseListing, r.resumeListing, r.renewListing, r.deleteListing]) {
      await expectLater(action('l-removed-mine'), throwsA(_apiError('FEED_LISTING_ACTION_NOT_ALLOWED')));
    }
    try {
      await r.listing('l-removed-mine');
      fail('visible');
    } on ApiError catch (e) {
      expect(FeedNotFoundReason.of(e), FeedNotFoundReason.removed);
    }
  });

  test('expiry on read (D-7): past expiresAt reads expired everywhere, renew brings it back', () async {
    final r = repo();
    clock = clock.add(const Duration(days: 30));
    expect((await r.listings(const FeedListingFilters())).items.map((l) => l.id), isNot(contains(_contractListing)));
    try {
      await r.listing(_contractListing);
      fail('visible');
    } on ApiError catch (e) {
      expect(FeedNotFoundReason.of(e), FeedNotFoundReason.expired);
    }
    final mine = await r.myListing(_contractListing);
    expect(mine.listing.status, FeedListingStatus.expired);
    expect(mine.allowedActions, [FeedListingAction.edit, FeedListingAction.renew, FeedListingAction.delete]);
    await expectLater(r.pauseListing(_contractListing), throwsA(_apiError('FEED_LISTING_ACTION_NOT_ALLOWED')));
    expect((await r.renewListing(_contractListing)).listing.status, FeedListingStatus.active);
    expect((await r.me()).listingCounts.active, greaterThan(0));
  });

  test('createListing: the same key and body give one listing, another body 422s', () async {
    final r = repo();
    final before = (await r.me()).listingCounts.active;
    final a = await r.createListing(draft, idempotencyKey: 'k-1');
    final b = await r.createListing(draft, idempotencyKey: 'k-1');
    expect(b.listing.id, a.listing.id);
    expect((await r.me()).listingCounts.active, before + 1);
    expect(a.listing.status, FeedListingStatus.active);
    await expectLater(
      r.createListing(
        const FeedListingDraft(
          typeId: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
          title: 'عنوان آخر',
          quantity: 1,
          unit: FeedUnit.kg,
          priceHalalasPerUnit: 100,
          city: 'الخرج',
          location: GeoPoint(24.1, 47.3),
          imageMediaIds: ['m-1'],
        ),
        idempotencyKey: 'k-1',
      ),
      throwsA(_apiError('IDEMPOTENCY_KEY_REUSED')),
    );
  });

  test('seller-only routes need an approved, unbanned seller', () async {
    await expectLater(
      repo(status: FeedSellerStatus.none).createListing(draft, idempotencyKey: 'k'),
      throwsA(_apiError('FEED_SELLER_REQUIRED')),
    );
    await expectLater(
      repo(status: FeedSellerStatus.banned).createListing(draft, idempotencyKey: 'k'),
      throwsA(_apiError('FEED_BANNED')),
    );
    // K-11: a banned seller still reads, pauses and deletes his listings.
    final banned = repo(status: FeedSellerStatus.banned);
    final mine = (await banned.myListings(status: FeedListingStatus.active)).items.first;
    expect((await banned.pauseListing(mine.listing.id)).listing.status, FeedListingStatus.paused);
    // …but resume and renew stay refused.
    await expectLater(banned.resumeListing(mine.listing.id), throwsA(_apiError('FEED_BANNED')));
    await expectLater(banned.renewListing(mine.listing.id), throwsA(_apiError('FEED_BANNED')));
    final me = await repo(status: FeedSellerStatus.banned).me();
    expect(me.feedBanned, isTrue);
    expect(me.sellerStatus, FeedSellerStatus.banned);
  });

  test('apply is idempotent while pending; rejected can apply again', () async {
    final r = repo(status: FeedSellerStatus.rejected);
    expect((await r.me()).application!.rejectionReasonCode, FeedRejectionReason.invalidRegistration);
    const app = FeedApplicationDraft(
      businessName: 'مؤسسة الواحة للأعلاف',
      city: 'الخرج',
      typeIds: ['0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61'],
    );
    final first = await r.apply(app);
    final second = await r.apply(app);
    expect(second.id, first.id);
    expect(first.status, FeedApplicationStatus.pending);
    expect((await r.me()).sellerStatus, FeedSellerStatus.pending);
    await expectLater(repo().apply(app), throwsA(_apiError('FEED_ALREADY_SELLER')));
  });

  test('respond twice: one conversation, responsesCount +1 once', () async {
    final r = repo();
    final before = (await r.buyRequest(_contractRequest)).responsesCount;
    final a = await r.respond(_contractRequest);
    final b = await r.respond(_contractRequest);
    expect(b.id, a.id);
    expect(a.contextType, 'feed_buy_request');
    expect((await r.buyRequest(_contractRequest)).responsesCount, before + 1);
    await expectLater(
      repo(status: FeedSellerStatus.pending).respond(_contractRequest),
      throwsA(_apiError('FEED_SELLER_REQUIRED')),
    );
    await expectLater(r.respond('r-corn-mine'), throwsA(_apiError('CONVERSATION_SELF')));
  });

  test('buy requests: close and its no-op, the board, a closed request answers 409 on respond', () async {
    final r = repo();
    expect((await r.buyRequests(limit: 2)).items, hasLength(2));
    final closed = await r.closeBuyRequest('r-corn-mine');
    expect(closed.request.status, FeedBuyRequestStatus.closed);
    expect(closed.allowedActions, isEmpty);
    expect((await r.closeBuyRequest('r-corn-mine')).request.status, FeedBuyRequestStatus.closed);
    final created = await r.createBuyRequest(
      const FeedBuyRequestDraft(
        typeId: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
        quantity: 5,
        unit: FeedUnit.ton,
        city: 'الرياض',
        neededBy: '2026-12-27',
      ),
      idempotencyKey: 'b-1',
    );
    // The end of the Riyadh day, earlier than now + 14 days.
    expect(created.request.expiresAt, DateTime.utc(2026, 12, 27, 20, 59, 59));
    expect(created.allowedActions, [FeedBuyRequestAction.edit, FeedBuyRequestAction.close]);
    clock = DateTime.utc(2026, 12, 28);
    expect((await r.myBuyRequests(status: FeedBuyRequestStatus.expired)).items.single.request.id, created.request.id);
  });

  test('browse filters, sort and paging', () async {
    final r = repo();
    final all = await r.listings(const FeedListingFilters(), limit: 2);
    expect(all.items, hasLength(2));
    expect(all.totalCount, 3);
    final rest = await r.listings(const FeedListingFilters(), cursor: all.nextCursor, limit: 2);
    expect(rest.items, hasLength(1));
    expect(rest.nextCursor, isNull);
    final cheap = await r.listings(const FeedListingFilters(sort: FeedSort.priceAsc));
    expect(cheap.items.first.priceHalalasPerUnit, 3800);
    expect((await r.listings(const FeedListingFilters(q: 'شعير'))).items.single.id, 'l-barley-hail');
    await expectLater(
      r.listings(const FeedListingFilters(sort: FeedSort.nearest)),
      throwsA(_apiError('VALIDATION_FAILED')),
    );
  });

  test('FeedNotFoundReason reads details.reason and tolerates unknown values', () {
    expect(
      FeedNotFoundReason.of(const ApiError(code: 'FEED_LISTING_NOT_FOUND', details: {'reason': 'paused'})),
      FeedNotFoundReason.paused,
    );
    expect(
      FeedNotFoundReason.of(const ApiError(code: 'FEED_LISTING_NOT_FOUND', details: {'reason': 'new'})),
      FeedNotFoundReason.unknown,
    );
    expect(FeedNotFoundReason.of(const ApiError(code: 'FEED_LISTING_NOT_FOUND', details: {'reason': null})), isNull);
    expect(FeedNotFoundReason.of(const ApiError(code: 'NOT_FOUND')), isNull);
    expect(FeedUnit.from('crate'), FeedUnit.unknown);
    expect(FeedListingAction.fromAll(['edit', 'boost', 'delete']), [FeedListingAction.edit, FeedListingAction.delete]);
  });

  test("«منذ …» uses the mock's clock, the wall clock otherwise", () {
    final c = ProviderContainer(overrides: [feedRepositoryProvider.overrideWithValue(repo())]);
    addTearDown(c.dispose);
    expect(c.read(feedClockProvider)(), DateTime.utc(2026, 12, 25, 12));
    final real = ProviderContainer(overrides: [feedRepositoryProvider.overrideWithValue(_NotMock())]);
    addTearDown(real.dispose);
    expect(real.read(feedClockProvider)().difference(DateTime.now()).abs(), lessThan(const Duration(seconds: 5)));
  });
}

class _NotMock implements FeedRepository {
  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}
