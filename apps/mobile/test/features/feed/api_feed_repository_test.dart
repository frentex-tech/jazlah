import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/features/feed/data/api_feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';

import '../../helpers/fake_api.dart';

// The JSON examples of docs/contracts/v11-part4/feed.md §3–§4, verbatim.
const Map<String, Object?> _type = {
  'id': '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
  'code': 'alfalfa',
  'name': {'ar': 'برسيم', 'en': 'Alfalfa'},
};

/// §3.2.
Map<String, Object?> _listing() => {
  'id': '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21',
  'type': _type,
  'title': 'برسيم حجازي درجة أولى',
  'description': 'برسيم نظيف محصود هذا الأسبوع، مكبوس ومحفوظ في مستودع مظلل.',
  'quantity': 120,
  'minOrderQuantity': 10,
  'unit': 'bale',
  'unitWeightKg': 20,
  'priceHalalasPerUnit': 3800,
  'pricePerKgHalalas': 190,
  'city': 'الخرج',
  'location': {'latitude': 24.16, 'longitude': 47.33},
  'distanceKm': 12.4,
  'images': [
    {
      'mediaId': '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51',
      'url': 'https://media.jazla-sa.com/feed/listing/9a1b2c3d.webp',
    },
  ],
  'deliveryAvailable': true,
  'deliveryNotes': 'داخل الخرج والرياض',
  'status': 'active',
  'expiresAt': '2027-01-24T09:00:00.000Z',
  'seller': {
    'id': '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01',
    'name': 'مؤسسة الواحة للأعلاف',
    'city': 'الخرج',
    'sellerSince': '2026-03-14T10:12:00.000Z',
  },
  'createdAt': '2026-12-25T09:00:00.000Z',
  'updatedAt': '2026-12-25T09:00:00.000Z',
};

/// §3.5.
Map<String, Object?> _request() => {
  'id': 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01',
  'type': _type,
  'quantity': 5,
  'unit': 'ton',
  'unitWeightKg': null,
  'budgetHalalasPerUnit': 185000,
  'city': 'الرياض',
  'location': null,
  'distanceKm': null,
  'neededBy': '2027-01-05',
  'notes': 'برسيم حجازي نظيف، الاستلام من المزرعة',
  'status': 'open',
  'expiresAt': '2027-01-05T20:59:59.000Z',
  'responsesCount': 3,
  'requester': {'firstName': 'منصور'},
  'createdAt': '2026-12-25T07:00:00.000Z',
};

/// §3.4: exact location, no distance.
Map<String, Object?> _mine() => {
  ..._listing(),
  'location': {'latitude': 24.1556, 'longitude': 47.3346},
  'distanceKm': null,
  'viewsCount': 42,
  'conversationsCount': 6,
  'allowedActions': ['edit', 'pause', 'renew', 'delete'],
  'removedReasonCode': null,
  'removedNote': null,
};

/// §3.8.
const Map<String, Object?> _rejected = {
  'id': 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51',
  'businessName': 'مؤسسة الواحة للأعلاف',
  'crNumber': '1010123456',
  'city': 'الخرج',
  'types': [_type],
  'documentMediaId': '4b5c6d7e-8f9a-4b1c-9d2e-3f4a5b6c7d81',
  'notes': null,
  'status': 'rejected',
  'rejectionReasonCode': 'invalid_registration',
  'rejectionNote': 'رقم السجل لا يطابق اسم النشاط',
  'createdAt': '2026-12-25T08:00:00.000Z',
  'decidedAt': '2026-12-25T11:30:00.000Z',
};

/// §4.5 respond, plus `counterpartReadUpToMessageId`, which chat.md §3.1 (it wins) has and feed.md's copy lacks.
const Map<String, Object?> _conversation = {
  'id': '6f1c0e2a-3b0d-4c1e-9a43-0c7b2f5d9e11',
  'context': {
    'type': 'feed_buy_request',
    'id': 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01',
    'title': null,
    'imageUrl': null,
    'status': 'open',
    'available': true,
    'priceHalalasPerUnit': 185000,
    'unit': 'ton',
    'unitWeightKg': null,
    'typeName': {'ar': 'برسيم', 'en': 'Alfalfa'},
    'quantity': 5,
  },
  'myRole': 'seller',
  'counterpart': {'userId': '9b2e7c4a-6d1f-4e3b-a5c8-7f0d1e2a3b4c', 'name': 'منصور العتيبي'},
  'lastMessage': null,
  'unreadCount': 0,
  'counterpartReadUpToMessageId': null,
  'blockedByMe': false,
  'blockedMe': false,
  'canSend': true,
  'readOnlyReason': null,
  'lastMessageAt': '2026-12-27T09:13:40.002Z',
  'createdAt': '2026-12-27T09:13:40.002Z',
};

void main() {
  const listingId = '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21';
  const requestId = 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01';

  test('a filtered browse sends every filter and maps the contract listing', () async {
    final http = FakeHttp(
      (_) => {
        'items': [_listing()],
        'nextCursor': 'WyIyMDI2LTEyLTI1VDA5OjAwOjAwLjAwMFoiLCI2YzFlMmY0MCJd',
        'totalCount': 24,
      },
    );
    final page = await ApiFeedRepository(apiFor(http)).listings(
      const FeedListingFilters(
        typeId: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
        city: 'الخرج',
        priceMin: 1000,
        priceMax: 5000,
        deliveryAvailable: true,
        q: 'برسيم',
        near: GeoPoint(24.7136, 46.6753),
        sort: FeedSort.priceAsc,
      ),
      cursor: 'c1',
      limit: 10,
    );
    final r = http.to('/v1/public/feed/listings').single;
    expect(r.queryParameters, {
      'near': '24.7136,46.6753',
      'typeId': '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
      'city': 'الخرج',
      'priceMin': 1000,
      'priceMax': 5000,
      'deliveryAvailable': 'true',
      'q': 'برسيم',
      'sort': 'price_asc',
      'cursor': 'c1',
      'limit': 10,
    });
    expect((page.nextCursor, page.totalCount), ('WyIyMDI2LTEyLTI1VDA5OjAwOjAwLjAwMFoiLCI2YzFlMmY0MCJd', 24));
    final l = page.items.single;
    expect((l.priceHalalasPerUnit, l.unit, l.unitWeightKg, l.pricePerKgHalalas), (3800, FeedUnit.bale, 20, 190));
    expect((l.quantity, l.minOrderQuantity, l.distanceKm), (120, 10, 12.4));
    expect(l.type.name.ar, 'برسيم');
    expect(l.location, const GeoPoint(24.16, 47.33));
    expect(l.images.map((i) => i.mediaId), ['9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51']);
    expect(l.status, FeedListingStatus.active);
    expect(l.seller.phone, isNull);
    expect(l.seller.sellerSince, DateTime.utc(2026, 3, 14, 10, 12));
    expect(l.expiresAt.isUtc, isTrue);
  });

  test('images keep the seller order; an unknown status reads unknown', () async {
    final http = FakeHttp(
      (_) => {
        ..._listing(),
        'status': 'archived_by_new_server',
        'images': [
          for (final m in ['m-3', 'm-1', 'm-2']) {'mediaId': m, 'url': 'https://x/$m.webp'},
        ],
      },
    );
    final l = await ApiFeedRepository(apiFor(http)).listing(listingId);
    expect(l.images.map((i) => i.mediaId), ['m-3', 'm-1', 'm-2']);
    expect(l.status, FeedListingStatus.unknown);
    expect(http.requests.single.path, '/v1/public/feed/listings/$listingId');
  });

  test('the signed-in detail carries the phone and the viewer flags', () async {
    final http = FakeHttp(
      (_) => {
        ..._listing(),
        'seller': {
          'id': '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01',
          'name': 'مؤسسة الواحة للأعلاف',
          'city': 'الخرج',
          'sellerSince': '2026-03-14T10:12:00.000Z',
          'phone': '+966501234567',
        },
        'isMine': false,
        'canChat': true,
        'blockedByMe': false,
        'blockedMe': false,
      },
    );
    final d = await ApiFeedRepository(apiFor(http)).listingDetail(listingId, near: const GeoPoint(24.7, 46.6));
    expect(http.requests.single.path, '/v1/customer/feed/listings/$listingId');
    expect(http.requests.single.queryParameters['near'], '24.7,46.6');
    expect(d.listing.seller.phone, '+966501234567');
    expect((d.isMine, d.canChat, d.blockedByMe), (false, true, false));
  });

  test('my listing: exact location, distance null, allowedActions in order', () async {
    final http = FakeHttp((_) => _mine());
    final m = await ApiFeedRepository(apiFor(http)).myListing(listingId);
    expect(m.listing.location, const GeoPoint(24.1556, 47.3346));
    expect(m.listing.distanceKm, isNull);
    expect((m.viewsCount, m.conversationsCount), (42, 6));
    expect(m.allowedActions, [
      FeedListingAction.edit,
      FeedListingAction.pause,
      FeedListingAction.renew,
      FeedListingAction.delete,
    ]);
    expect(m.removedReasonCode, isNull);
  });

  test('createListing sends the Idempotency-Key and the draft', () async {
    final http = FakeHttp((_) => HttpAnswer(201, _mine()));
    const draft = FeedListingDraft(
      typeId: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
      title: 'برسيم حجازي درجة أولى',
      quantity: 120,
      unit: FeedUnit.bale,
      unitWeightKg: 20,
      priceHalalasPerUnit: 3800,
      city: 'الخرج',
      location: GeoPoint(24.1556, 47.3346),
      imageMediaIds: ['9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51'],
      deliveryAvailable: true,
    );
    final m = await ApiFeedRepository(apiFor(http)).createListing(draft, idempotencyKey: 'k-1');
    final r = http.to('/v1/customer/feed/my/listings').single;
    expect(r.method, 'POST');
    expect(r.headers['Idempotency-Key'], 'k-1');
    expect(jsonBody(r), {
      'typeId': '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
      'title': 'برسيم حجازي درجة أولى',
      'quantity': 120,
      'unit': 'bale',
      'unitWeightKg': 20,
      'priceHalalasPerUnit': 3800,
      'city': 'الخرج',
      'location': {'latitude': 24.1556, 'longitude': 47.3346},
      'imageMediaIds': ['9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51'],
      'deliveryAvailable': true,
    });
    expect(m.listing.id, listingId);
  });

  test('createBuyRequest sends the key and neededBy as a calendar day', () async {
    final http = FakeHttp(
      (_) => HttpAnswer(201, {
        ..._request(),
        'allowedActions': ['edit', 'close'],
        'removedReasonCode': null,
        'removedNote': null,
      }),
    );
    final m = await ApiFeedRepository(apiFor(http)).createBuyRequest(
      const FeedBuyRequestDraft(
        typeId: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
        quantity: 5,
        unit: FeedUnit.ton,
        budgetHalalasPerUnit: 185000,
        city: 'الرياض',
        neededBy: '2027-01-05',
        notes: 'برسيم حجازي نظيف، الاستلام من المزرعة',
      ),
      idempotencyKey: 'k-2',
    );
    final r = http.to('/v1/customer/feed/my/buy-requests').single;
    expect(r.headers['Idempotency-Key'], 'k-2');
    expect(jsonBody(r), {
      'typeId': '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
      'quantity': 5,
      'unit': 'ton',
      'budgetHalalasPerUnit': 185000,
      'city': 'الرياض',
      'neededBy': '2027-01-05',
      'notes': 'برسيم حجازي نظيف، الاستلام من المزرعة',
    });
    final q = m.request;
    expect((q.quantity, q.unit, q.unitWeightKg, q.budgetHalalasPerUnit), (5, FeedUnit.ton, null, 185000));
    expect((q.neededBy, q.responsesCount, q.requesterFirstName), ('2027-01-05', 3, 'منصور'));
    expect((q.location, q.distanceKm, q.status), (null, null, FeedBuyRequestStatus.open));
    expect(m.allowedActions, [FeedBuyRequestAction.edit, FeedBuyRequestAction.close]);
  });

  test('the board sends its sort and maps the page; an unknown request status reads unknown', () async {
    final http = FakeHttp(
      (_) => {
        'items': [
          {..._request(), 'status': 'something_new'},
        ],
        'nextCursor': null,
        'totalCount': 2,
      },
    );
    final page = await ApiFeedRepository(apiFor(http)).buyRequests(city: 'الرياض', sort: FeedSort.priceAsc, limit: 2);
    expect(http.requests.single.uri.queryParameters, {'city': 'الرياض', 'sort': 'newest', 'limit': '2'});
    expect((page.totalCount, page.nextCursor), (2, null));
    expect(page.items.single.status, FeedBuyRequestStatus.unknown);
  });

  test('404 FEED_LISTING_NOT_FOUND with details.reason → ApiError with the reason', () async {
    final http = FakeHttp((_) => apiError(404, 'FEED_LISTING_NOT_FOUND', details: {'reason': 'paused'}));
    final error = await ApiFeedRepository(
      apiFor(http),
    ).listing(listingId).then<Object?>((_) => null, onError: (Object e) => e);
    expect(error, isA<ApiError>().having((e) => e.code, 'code', 'FEED_LISTING_NOT_FOUND'));
    expect(FeedNotFoundReason.of(error), FeedNotFoundReason.paused);
  });

  test('respond answers the conversation id and context', () async {
    final http = FakeHttp((_) => _conversation);
    final c = await ApiFeedRepository(apiFor(http)).respond(requestId);
    expect(http.requests.single.path, '/v1/customer/feed/buy-requests/$requestId/respond');
    expect((c.id, c.contextType, c.contextId), ('6f1c0e2a-3b0d-4c1e-9a43-0c7b2f5d9e11', 'feed_buy_request', requestId));
  });

  test('me with a rejected application: the reason code and note', () async {
    final http = FakeHttp(
      (_) => {
        'sellerStatus': 'rejected',
        'isSeller': false,
        'application': _rejected,
        'listingCounts': {'active': 0, 'paused': 0, 'expired': 0, 'removed': 0},
        'maxActiveListings': 20,
        'feedBanned': false,
      },
    );
    final me = await ApiFeedRepository(apiFor(http)).me();
    expect(me.sellerStatus, FeedSellerStatus.rejected);
    expect(me.feedBanned, isFalse);
    expect(me.maxActiveListings, 20);
    final a = me.application!;
    expect(
      (a.status, a.rejectionReasonCode),
      (FeedApplicationStatus.rejected, FeedRejectionReason.invalidRegistration),
    );
    expect(a.rejectionNote, 'رقم السجل لا يطابق اسم النشاط');
    expect(a.types.single.code, 'alfalfa');
    expect(a.decidedAt, DateTime.utc(2026, 12, 25, 11, 30));
  });

  test('me of a banned caller: feedBanned and sellerStatus banned', () async {
    final http = FakeHttp(
      (_) => {
        'sellerStatus': 'banned',
        'isSeller': true,
        'application': null,
        'listingCounts': {'active': 0, 'paused': 0, 'expired': 0, 'removed': 2},
        'maxActiveListings': 20,
        'feedBanned': true,
      },
    );
    final me = await ApiFeedRepository(apiFor(http)).me();
    expect((me.sellerStatus, me.feedBanned, me.isSeller), (FeedSellerStatus.banned, true, true));
  });

  test('signed in, the browse lists read /customer/feed (blocked users hidden); a guest the public ones', () async {
    final http = FakeHttp(
      (_) => {'items': <Object>[], 'nextCursor': null, 'totalCount': 0},
    );
    var signedIn = true;
    final repo = ApiFeedRepository(apiFor(http), signedIn: () => signedIn);
    await repo.listings(const FeedListingFilters());
    await repo.buyRequests();
    signedIn = false;
    await repo.listings(const FeedListingFilters());
    await repo.buyRequests();
    expect(http.requests.map((r) => r.path), [
      '/v1/customer/feed/listings',
      '/v1/customer/feed/buy-requests',
      '/v1/public/feed/listings',
      '/v1/public/feed/buy-requests',
    ]);
  });

  test('updateListing writes the cleared optional fields as explicit nulls', () async {
    final http = FakeHttp((_) => HttpAnswer(200, _mine()));
    const draft = FeedListingDraft(
      typeId: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
      title: 'برسيم',
      quantity: 5,
      unit: FeedUnit.ton,
      priceHalalasPerUnit: 185000,
      city: 'الخرج',
      location: GeoPoint(24.1556, 47.3346),
      imageMediaIds: ['9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51'],
    );
    await ApiFeedRepository(apiFor(http)).updateListing(listingId, draft);
    final r = http.to('/v1/customer/feed/my/listings/$listingId').single;
    expect(r.method, 'PATCH');
    expect(jsonBody(r), {
      'typeId': '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
      'title': 'برسيم',
      'description': null,
      'quantity': 5,
      'minOrderQuantity': null,
      'unit': 'ton',
      'unitWeightKg': null,
      'priceHalalasPerUnit': 185000,
      'city': 'الخرج',
      'location': {'latitude': 24.1556, 'longitude': 47.3346},
      'imageMediaIds': ['9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51'],
      'deliveryAvailable': false,
      'deliveryNotes': null,
    });
  });
}
