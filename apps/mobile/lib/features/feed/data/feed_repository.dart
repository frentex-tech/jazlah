import 'dart:math' as math;

import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/feed/domain/feed.dart';

/// The feed routes the app uses (feed.md §4.1–§4.5). Every action answers the body of the next GET (§0).
abstract interface class FeedRepository {
  /// §4.1, public.
  Future<List<FeedType>> types();
  Future<List<String>> cities();
  Future<FeedPage<FeedListing>> listings(FeedListingFilters filters, {String? cursor, int limit = 20});

  /// The public detail; a listing others can't see throws `FEED_LISTING_NOT_FOUND` ([FeedNotFoundReason.of]).
  Future<FeedListing> listing(String id, {GeoPoint? near});
  Future<FeedPage<FeedBuyRequest>> buyRequests({
    String? typeId,
    String? city,
    GeoPoint? near,
    FeedSort sort = FeedSort.newest,
    String? cursor,
    int limit = 20,
  });
  Future<FeedBuyRequest> buyRequest(String id);

  /// §4.2, signed in. The owner also reads their own listing in any status but `deleted`.
  Future<FeedListingDetail> listingDetail(String id, {GeoPoint? near});
  Future<FeedBuyRequestDetail> buyRequestDetail(String id);

  /// §4.3.
  Future<FeedMe> me();

  /// A second apply while one is pending returns it unchanged.
  Future<FeedSellerApplication> apply(FeedApplicationDraft draft);

  /// §4.4, approved sellers. Without [status], everything but `deleted`, newest first.
  Future<FeedPage<MyFeedListing>> myListings({FeedListingStatus? status, String? cursor, int limit = 20});
  Future<MyFeedListing> myListing(String id);

  /// The same [idempotencyKey] with the same draft answers the first listing.
  Future<MyFeedListing> createListing(FeedListingDraft draft, {required String idempotencyKey});
  Future<MyFeedListing> updateListing(String id, FeedListingDraft draft);
  Future<MyFeedListing> pauseListing(String id);
  Future<MyFeedListing> resumeListing(String id);
  Future<MyFeedListing> renewListing(String id);
  Future<MyFeedListing> deleteListing(String id);

  /// §4.5.
  Future<MyFeedBuyRequest> createBuyRequest(FeedBuyRequestDraft draft, {required String idempotencyKey});
  Future<FeedPage<MyFeedBuyRequest>> myBuyRequests({FeedBuyRequestStatus? status, String? cursor, int limit = 20});
  Future<MyFeedBuyRequest> closeBuyRequest(String id);

  /// «أرسل عرضك»: the seller's conversation on the request (the same one on a second tap).
  Future<FeedConversation> respond(String requestId);

  /// §5: the media id of an uploaded local image (`feed.listing-image` / `feed.seller-document`).
  Future<String> uploadListingImage(String path);
  Future<String> uploadSellerDocument(String path);
}

// shortcut: the generated client has no feed endpoints until #149's OpenAPI lands; regenerate and map, then delete this line.
class ApiFeedRepository implements FeedRepository {
  ApiFeedRepository(this.api);

  final JazlaApi api;

  @override
  Future<List<FeedType>> types() => throw UnimplementedError();
  @override
  Future<List<String>> cities() => throw UnimplementedError();
  @override
  Future<FeedPage<FeedListing>> listings(FeedListingFilters filters, {String? cursor, int limit = 20}) =>
      throw UnimplementedError();
  @override
  Future<FeedListing> listing(String id, {GeoPoint? near}) => throw UnimplementedError();
  @override
  Future<FeedPage<FeedBuyRequest>> buyRequests({
    String? typeId,
    String? city,
    GeoPoint? near,
    FeedSort sort = FeedSort.newest,
    String? cursor,
    int limit = 20,
  }) => throw UnimplementedError();
  @override
  Future<FeedBuyRequest> buyRequest(String id) => throw UnimplementedError();
  @override
  Future<FeedListingDetail> listingDetail(String id, {GeoPoint? near}) => throw UnimplementedError();
  @override
  Future<FeedBuyRequestDetail> buyRequestDetail(String id) => throw UnimplementedError();
  @override
  Future<FeedMe> me() => throw UnimplementedError();
  @override
  Future<FeedSellerApplication> apply(FeedApplicationDraft draft) => throw UnimplementedError();
  @override
  Future<FeedPage<MyFeedListing>> myListings({FeedListingStatus? status, String? cursor, int limit = 20}) =>
      throw UnimplementedError();
  @override
  Future<MyFeedListing> myListing(String id) => throw UnimplementedError();
  @override
  Future<MyFeedListing> createListing(FeedListingDraft draft, {required String idempotencyKey}) =>
      throw UnimplementedError();
  @override
  Future<MyFeedListing> updateListing(String id, FeedListingDraft draft) => throw UnimplementedError();
  @override
  Future<MyFeedListing> pauseListing(String id) => throw UnimplementedError();
  @override
  Future<MyFeedListing> resumeListing(String id) => throw UnimplementedError();
  @override
  Future<MyFeedListing> renewListing(String id) => throw UnimplementedError();
  @override
  Future<MyFeedListing> deleteListing(String id) => throw UnimplementedError();
  @override
  Future<MyFeedBuyRequest> createBuyRequest(FeedBuyRequestDraft draft, {required String idempotencyKey}) =>
      throw UnimplementedError();
  @override
  Future<FeedPage<MyFeedBuyRequest>> myBuyRequests({FeedBuyRequestStatus? status, String? cursor, int limit = 20}) =>
      throw UnimplementedError();
  @override
  Future<MyFeedBuyRequest> closeBuyRequest(String id) => throw UnimplementedError();
  @override
  Future<FeedConversation> respond(String requestId) => throw UnimplementedError();
  @override
  Future<String> uploadListingImage(String path) => throw UnimplementedError();
  @override
  Future<String> uploadSellerDocument(String path) => throw UnimplementedError();
}

const _alfalfa = FeedType(
  id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
  code: 'alfalfa',
  name: LocalizedText('برسيم', 'Alfalfa'),
  sortOrder: 1,
);
const _barley = FeedType(
  id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a62',
  code: 'barley',
  name: LocalizedText('شعير', 'Barley'),
  sortOrder: 2,
);
const _concentrate = FeedType(
  id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a63',
  code: 'concentrate',
  name: LocalizedText('علف مركز', 'Concentrate feed'),
  sortOrder: 3,
);
const _straw = FeedType(
  id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a64',
  code: 'straw',
  name: LocalizedText('تبن', 'Straw'),
  sortOrder: 4,
);
const _corn = FeedType(
  id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a65',
  code: 'corn',
  name: LocalizedText('ذرة', 'Corn'),
  sortOrder: 5,
);

/// A listing row as the server stores it; the views are built on read.
class _Listing {
  _Listing({
    required this.id,
    required this.sellerId,
    required this.type,
    required this.title,
    required this.quantity,
    required this.unit,
    required this.price,
    required this.city,
    required this.location,
    required this.images,
    required this.createdAt,
    required this.expiresAt,
    this.description,
    this.minOrderQuantity,
    this.unitWeightKg,
    this.deliveryAvailable = false,
    this.deliveryNotes,
    this.status = FeedListingStatus.active,
    this.viewsCount = 0,
    this.conversationsCount = 0,
    this.removedReasonCode,
    this.removedNote,
  }) : updatedAt = createdAt;

  final String id;
  final String sellerId;
  FeedType type;
  String title;
  String? description;
  int quantity;
  int? minOrderQuantity;
  FeedUnit unit;
  int? unitWeightKg;
  int price;
  String city;
  GeoPoint location;
  List<FeedImage> images;
  bool deliveryAvailable;
  String? deliveryNotes;
  FeedListingStatus status;
  DateTime expiresAt;
  final DateTime createdAt;
  DateTime updatedAt;
  int viewsCount;
  int conversationsCount;
  FeedRemovalReason? removedReasonCode;
  String? removedNote;
}

class _BuyRequest {
  _BuyRequest({
    required this.id,
    required this.requesterId,
    required this.type,
    required this.quantity,
    required this.unit,
    required this.city,
    required this.createdAt,
    required this.expiresAt,
    this.requesterFirstName,
    this.unitWeightKg,
    this.budget,
    this.location,
    this.neededBy,
    this.notes,
    this.responsesCount = 0,
  });

  final String id;
  final String requesterId;
  final String? requesterFirstName;
  final FeedType type;
  final int quantity;
  final FeedUnit unit;
  final int? unitWeightKg;
  final int? budget;
  final String city;
  final GeoPoint? location;
  final String? neededBy;
  final String? notes;
  FeedBuyRequestStatus status = FeedBuyRequestStatus.open;
  final DateTime createdAt;
  final DateTime expiresAt;
  int responsesCount;
}

/// The feed in memory (USE_MOCKS and tests), seeded with the contract's examples. Every action changes the state
/// the next read returns, and follows feed.md §2 (no-ops answer the same body, other moves 409). The signed-in user
/// is the contract's seller «مؤسسة الواحة للأعلاف» with [sellerStatus].
class MockFeedRepository implements FeedRepository {
  MockFeedRepository({
    this.sellerStatus = FeedSellerStatus.approved,
    DateTime Function()? now,
    this.delay = const Duration(milliseconds: 400),
  }) : now = now ?? DateTime.now {
    _seed();
  }

  static const meId = '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01';
  static const listingDays = 30;
  static const buyRequestDays = 14;
  static const maxActiveListings = 20;
  static const maxOpenBuyRequests = 10;
  static const List<FeedType> seededTypes = [_alfalfa, _barley, _concentrate, _straw, _corn];

  /// Tests change it to walk the seller states; `banned` is moderation's ban (`feedBanned`).
  FeedSellerStatus sellerStatus;
  final DateTime Function() now;
  final Duration delay;

  final _listings = <_Listing>[];
  final _requests = <_BuyRequest>[];
  final _sellers = <String, FeedSeller>{};
  final _listingKeys = <String, (FeedListingDraft, String)>{};
  final _requestKeys = <String, (FeedBuyRequestDraft, String)>{};

  /// (requestId) → conversation id: this seller's responses.
  final _responses = <String, String>{};
  final _media = <String, String>{};
  FeedSellerApplication? _application;
  var _next = 1;

  DateTime get _now => now().toUtc();

  void _seed() {
    final t = _now;
    _sellers[meId] = FeedSeller(
      id: meId,
      name: 'مؤسسة الواحة للأعلاف',
      city: 'الخرج',
      sellerSince: DateTime.utc(2026, 3, 14, 10, 12),
      phone: '+966501234567',
    );
    _sellers['s-hail'] = FeedSeller(
      id: 's-hail',
      name: 'مزارع حائل الخضراء',
      city: 'حائل',
      sellerSince: DateTime.utc(2025, 11, 2, 8),
      phone: '+966551112233',
    );
    _sellers['s-qassim'] = FeedSeller(
      id: 's-qassim',
      name: 'أعلاف القصيم',
      city: 'بريدة',
      sellerSince: DateTime.utc(2026, 6, 20, 9),
      phone: '+966509998877',
    );
    FeedImage img(String id) => FeedImage(mediaId: id, url: 'https://media.jazla-sa.com/feed/listing/$id.webp');
    _listings.addAll([
      // The contract's §3.2 listing.
      _Listing(
        id: '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21',
        sellerId: meId,
        type: _alfalfa,
        title: 'برسيم حجازي درجة أولى',
        description: 'برسيم نظيف محصود هذا الأسبوع، مكبوس ومحفوظ في مستودع مظلل.',
        quantity: 120,
        minOrderQuantity: 10,
        unit: FeedUnit.bale,
        unitWeightKg: 20,
        price: 3800,
        city: 'الخرج',
        location: const GeoPoint(24.1556, 47.3346),
        images: [
          const FeedImage(
            mediaId: '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51',
            url: 'https://media.jazla-sa.com/feed/listing/9a1b2c3d.webp',
          ),
        ],
        deliveryAvailable: true,
        deliveryNotes: 'داخل الخرج والرياض',
        createdAt: t.subtract(const Duration(hours: 3)),
        expiresAt: t.add(const Duration(days: 29)),
        viewsCount: 42,
        conversationsCount: 6,
      ),
      _Listing(
        id: 'l-barley-hail',
        sellerId: 's-hail',
        type: _barley,
        title: 'شعير أسترالي نظيف',
        description: 'شعير مستورد بحالة ممتازة، أكياس 50 كجم.',
        quantity: 400,
        unit: FeedUnit.bag,
        unitWeightKg: 50,
        price: 6500,
        city: 'حائل',
        location: const GeoPoint(27.5114, 41.7208),
        images: [img('m-barley')],
        createdAt: t.subtract(const Duration(days: 1)),
        expiresAt: t.add(const Duration(days: 20)),
      ),
      _Listing(
        id: 'l-straw-qassim',
        sellerId: 's-qassim',
        type: _straw,
        title: 'تبن قمح مكبوس',
        quantity: 15,
        unit: FeedUnit.ton,
        price: 90000,
        city: 'بريدة',
        location: const GeoPoint(26.3592, 43.9818),
        images: [img('m-straw')],
        deliveryAvailable: true,
        createdAt: t.subtract(const Duration(days: 2)),
        expiresAt: t.add(const Duration(days: 12)),
      ),
      _Listing(
        id: 'l-concentrate-mine',
        sellerId: meId,
        type: _concentrate,
        title: 'علف مركز للأغنام 16%',
        quantity: 80,
        unit: FeedUnit.bag,
        unitWeightKg: 40,
        price: 5200,
        city: 'الخرج',
        location: const GeoPoint(24.1500, 47.3000),
        images: [img('m-concentrate')],
        status: FeedListingStatus.paused,
        createdAt: t.subtract(const Duration(days: 5)),
        expiresAt: t.add(const Duration(days: 25)),
        viewsCount: 18,
        conversationsCount: 1,
      ),
      _Listing(
        id: 'l-corn-mine',
        sellerId: meId,
        type: _corn,
        title: 'ذرة صفراء مجروشة',
        quantity: 2000,
        unit: FeedUnit.kg,
        price: 150,
        city: 'الخرج',
        location: const GeoPoint(24.1400, 47.3100),
        images: [img('m-corn')],
        status: FeedListingStatus.expired,
        createdAt: t.subtract(const Duration(days: 35)),
        expiresAt: t.subtract(const Duration(days: 5)),
        viewsCount: 64,
        conversationsCount: 3,
      ),
      _Listing(
        id: 'l-removed-mine',
        sellerId: meId,
        type: _alfalfa,
        title: 'برسيم بسعر خاص',
        quantity: 50,
        unit: FeedUnit.bale,
        price: 1000,
        city: 'الخرج',
        location: const GeoPoint(24.1600, 47.3200),
        images: [img('m-removed')],
        status: FeedListingStatus.removed,
        createdAt: t.subtract(const Duration(days: 8)),
        expiresAt: t.add(const Duration(days: 22)),
        viewsCount: 9,
        removedReasonCode: FeedRemovalReason.misleading,
        removedNote: 'السعر لا يطابق الوصف',
      ),
    ]);
    _requests.addAll([
      // The contract's §3.5 request.
      _BuyRequest(
        id: 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01',
        requesterId: 'u-mansour',
        requesterFirstName: 'منصور',
        type: _alfalfa,
        quantity: 5,
        unit: FeedUnit.ton,
        budget: 185000,
        city: 'الرياض',
        neededBy: '2027-01-05',
        notes: 'برسيم حجازي نظيف، الاستلام من المزرعة',
        responsesCount: 3,
        createdAt: t.subtract(const Duration(hours: 5)),
        expiresAt: t.add(const Duration(days: 11)),
      ),
      _BuyRequest(
        id: 'r-barley-200',
        requesterId: 'u-khalid',
        requesterFirstName: 'خالد',
        type: _barley,
        quantity: 200,
        unit: FeedUnit.bag,
        unitWeightKg: 50,
        city: 'بريدة',
        location: const GeoPoint(26.36, 43.98),
        createdAt: t.subtract(const Duration(days: 1)),
        expiresAt: t.add(const Duration(days: 13)),
      ),
      _BuyRequest(
        id: 'r-straw-noname',
        requesterId: 'u-noname',
        type: _straw,
        quantity: 3,
        unit: FeedUnit.ton,
        budget: 80000,
        city: 'جدة',
        responsesCount: 1,
        createdAt: t.subtract(const Duration(days: 2)),
        expiresAt: t.add(const Duration(days: 12)),
      ),
      _BuyRequest(
        id: 'r-corn-mine',
        requesterId: meId,
        requesterFirstName: 'عبدالله',
        type: _corn,
        quantity: 500,
        unit: FeedUnit.kg,
        city: 'الخرج',
        createdAt: t.subtract(const Duration(days: 3)),
        expiresAt: t.add(const Duration(days: 11)),
      ),
    ]);
    _application = switch (sellerStatus) {
      FeedSellerStatus.none || FeedSellerStatus.unknown => null,
      FeedSellerStatus.rejected => FeedSellerApplication(
        id: 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51',
        businessName: 'مؤسسة الواحة للأعلاف',
        crNumber: '1010123456',
        city: 'الخرج',
        types: const [_alfalfa],
        documentMediaId: '4b5c6d7e-8f9a-4b1c-9d2e-3f4a5b6c7d81',
        status: FeedApplicationStatus.rejected,
        rejectionReasonCode: FeedRejectionReason.invalidRegistration,
        rejectionNote: 'رقم السجل لا يطابق اسم النشاط',
        createdAt: DateTime.utc(2026, 12, 25, 8),
        decidedAt: DateTime.utc(2026, 12, 25, 11, 30),
      ),
      FeedSellerStatus.pending => FeedSellerApplication(
        id: 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51',
        businessName: 'مؤسسة الواحة للأعلاف',
        city: 'الخرج',
        types: const [_alfalfa],
        status: FeedApplicationStatus.pending,
        createdAt: DateTime.utc(2026, 12, 25, 8),
      ),
      FeedSellerStatus.approved || FeedSellerStatus.banned => FeedSellerApplication(
        id: 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51',
        businessName: 'مؤسسة الواحة للأعلاف',
        city: 'الخرج',
        types: const [_alfalfa],
        status: FeedApplicationStatus.approved,
        createdAt: DateTime.utc(2026, 12, 25, 8),
        decidedAt: DateTime.utc(2026, 12, 25, 9),
      ),
    };
  }

  Future<void> _wait() async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    _expire();
  }

  /// D-7: status is read as of now.
  void _expire() {
    final t = _now;
    for (final l in _listings) {
      if ((l.status == FeedListingStatus.active || l.status == FeedListingStatus.paused) && !l.expiresAt.isAfter(t)) {
        l.status = FeedListingStatus.expired;
      }
    }
    for (final r in _requests) {
      if (r.status == FeedBuyRequestStatus.open && !r.expiresAt.isAfter(t)) r.status = FeedBuyRequestStatus.expired;
    }
  }

  String _id(String prefix) => '$prefix-${_next++}';

  FeedType _type(String id) => seededTypes.firstWhere(
    (t) => t.id == id,
    orElse: () => throw const ApiError(
      code: 'VALIDATION_FAILED',
      details: [
        {'field': 'typeId'},
      ],
    ),
  );

  void _assertSeller() {
    if (sellerStatus == FeedSellerStatus.banned) throw const ApiError(code: 'FEED_BANNED');
    if (sellerStatus != FeedSellerStatus.approved) throw const ApiError(code: 'FEED_SELLER_REQUIRED');
  }

  // ---- views

  static int? _perKg(int price, FeedUnit unit, int? weight) => switch ((unit, weight)) {
    (FeedUnit.ton, _) => _roundHalfUp(price, 1000),
    (FeedUnit.kg, _) => price,
    (FeedUnit.bale || FeedUnit.bag, final w?) when w > 0 => _roundHalfUp(price, w),
    _ => null,
  };

  static int _roundHalfUp(int a, int b) => (2 * a + b) ~/ (2 * b);

  static GeoPoint _rounded(GeoPoint p) => GeoPoint((p.latitude * 100).round() / 100, (p.longitude * 100).round() / 100);

  /// Great-circle km, rounded to 0.1.
  static double _km(GeoPoint a, GeoPoint b) {
    double rad(double d) => d * math.pi / 180;
    final dLat = rad(b.latitude - a.latitude);
    final dLng = rad(b.longitude - a.longitude);
    final h =
        math.pow(math.sin(dLat / 2), 2) +
        math.cos(rad(a.latitude)) * math.cos(rad(b.latitude)) * math.pow(math.sin(dLng / 2), 2);
    return (12742 * math.asin(math.sqrt(h)) * 10).round() / 10;
  }

  FeedListing _view(_Listing l, {GeoPoint? near, bool owner = false, bool phone = false}) {
    final s = _sellers[l.sellerId]!;
    return FeedListing(
      id: l.id,
      type: l.type,
      title: l.title,
      description: l.description,
      quantity: l.quantity,
      minOrderQuantity: l.minOrderQuantity,
      unit: l.unit,
      unitWeightKg: l.unitWeightKg,
      priceHalalasPerUnit: l.price,
      pricePerKgHalalas: _perKg(l.price, l.unit, l.unitWeightKg),
      city: l.city,
      location: owner ? l.location : _rounded(l.location),
      distanceKm: owner || near == null ? null : _km(near, l.location),
      images: List.unmodifiable(l.images),
      deliveryAvailable: l.deliveryAvailable,
      deliveryNotes: l.deliveryNotes,
      status: l.status,
      expiresAt: l.expiresAt,
      seller: phone ? s : FeedSeller(id: s.id, name: s.name, city: s.city, sellerSince: s.sellerSince),
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
    );
  }

  /// §2.2, without the no-ops.
  static List<FeedListingAction> _actions(FeedListingStatus s) => switch (s) {
    FeedListingStatus.active => const [
      FeedListingAction.edit,
      FeedListingAction.pause,
      FeedListingAction.renew,
      FeedListingAction.delete,
    ],
    FeedListingStatus.paused => const [
      FeedListingAction.edit,
      FeedListingAction.resume,
      FeedListingAction.renew,
      FeedListingAction.delete,
    ],
    FeedListingStatus.expired => const [FeedListingAction.edit, FeedListingAction.renew, FeedListingAction.delete],
    _ => const [],
  };

  MyFeedListing _mine(_Listing l) => MyFeedListing(
    _view(l, owner: true, phone: true),
    viewsCount: l.viewsCount,
    conversationsCount: l.conversationsCount,
    allowedActions: _actions(l.status),
    removedReasonCode: l.removedReasonCode,
    removedNote: l.removedNote,
  );

  FeedBuyRequest _requestView(_BuyRequest r, {GeoPoint? near, bool owner = false}) => FeedBuyRequest(
    id: r.id,
    type: r.type,
    quantity: r.quantity,
    unit: r.unit,
    unitWeightKg: r.unitWeightKg,
    budgetHalalasPerUnit: r.budget,
    city: r.city,
    location: r.location == null || owner ? r.location : _rounded(r.location!),
    distanceKm: owner || near == null || r.location == null ? null : _km(near, r.location!),
    neededBy: r.neededBy,
    notes: r.notes,
    status: r.status,
    expiresAt: r.expiresAt,
    responsesCount: r.responsesCount,
    requesterFirstName: r.requesterFirstName,
    createdAt: r.createdAt,
  );

  MyFeedBuyRequest _myRequest(_BuyRequest r) => MyFeedBuyRequest(
    _requestView(r, owner: true),
    allowedActions: r.status == FeedBuyRequestStatus.open
        ? const [FeedBuyRequestAction.edit, FeedBuyRequestAction.close]
        : const [],
  );

  /// Offset cursors (the API's are opaque keysets).
  static FeedPage<T> _page<T>(List<T> all, String? cursor, int limit, {bool total = false}) {
    final from = int.tryParse(cursor ?? '') ?? 0;
    final to = math.min(from + limit, all.length);
    return FeedPage(
      from >= all.length ? <T>[] : all.sublist(from, to),
      to < all.length ? '$to' : null,
      totalCount: total ? all.length : null,
    );
  }

  _Listing _visibleListing(String id) {
    final l = _listings.where((l) => l.id == id).firstOrNull;
    if (l != null && l.status == FeedListingStatus.active) return l;
    throw ApiError(code: FeedNotFoundReason.listingNotFound, details: {'reason': l?.status.code});
  }

  _BuyRequest _visibleRequest(String id) {
    final r = _requests.where((r) => r.id == id).firstOrNull;
    if (r != null && r.status == FeedBuyRequestStatus.open) return r;
    throw ApiError(code: FeedNotFoundReason.buyRequestNotFound, details: {'reason': r?.status.code});
  }

  _Listing _myRow(String id) => _listings.firstWhere(
    (l) => l.id == id && l.sellerId == meId,
    orElse: () => throw const ApiError(code: 'NOT_FOUND'),
  );

  int get _liveCount => _listings
      .where(
        (l) => l.sellerId == meId && (l.status == FeedListingStatus.active || l.status == FeedListingStatus.paused),
      )
      .length;

  Never _notAllowed(FeedListingStatus s, FeedListingAction a) =>
      throw ApiError(code: 'FEED_LISTING_ACTION_NOT_ALLOWED', details: {'status': s.code, 'action': a.code});

  void _checkLimit() {
    if (_liveCount >= maxActiveListings) {
      throw const ApiError(code: 'FEED_LISTING_LIMIT', details: {'max': maxActiveListings});
    }
  }

  // ---- public

  @override
  Future<List<FeedType>> types() async {
    await _wait();
    return seededTypes;
  }

  @override
  Future<List<String>> cities() async {
    await _wait();
    return const ['الرياض', 'جدة', 'الدمام', 'بريدة', 'الخرج', 'حائل'];
  }

  @override
  Future<FeedPage<FeedListing>> listings(FeedListingFilters filters, {String? cursor, int limit = 20}) async {
    await _wait();
    final f = filters;
    if (f.sort == FeedSort.nearest && f.near == null ||
        f.priceMin != null && f.priceMax != null && f.priceMin! > f.priceMax!) {
      throw const ApiError(code: 'VALIDATION_FAILED');
    }
    final q = f.q?.trim().toLowerCase();
    bool hit(_Listing l) =>
        q == null ||
        [
          l.title,
          l.description ?? '',
          _sellers[l.sellerId]!.name,
          l.type.name.ar,
          l.type.name.en,
        ].any((s) => s.toLowerCase().contains(q));
    final items = [
      for (final l in _listings)
        if (l.status == FeedListingStatus.active &&
            (f.typeId == null || l.type.id == f.typeId) &&
            (f.city == null || l.city == f.city) &&
            (f.priceMin == null || l.price >= f.priceMin!) &&
            (f.priceMax == null || l.price <= f.priceMax!) &&
            (!f.deliveryAvailable || l.deliveryAvailable) &&
            hit(l))
          _view(l, near: f.near),
    ];
    final cmp = switch (f.sort) {
      FeedSort.newest => (FeedListing a, FeedListing b) => b.createdAt.compareTo(a.createdAt),
      FeedSort.nearest => (FeedListing a, FeedListing b) => a.distanceKm!.compareTo(b.distanceKm!),
      FeedSort.priceAsc => (FeedListing a, FeedListing b) => a.priceHalalasPerUnit.compareTo(b.priceHalalasPerUnit),
      FeedSort.priceDesc => (FeedListing a, FeedListing b) => b.priceHalalasPerUnit.compareTo(a.priceHalalasPerUnit),
    };
    items.sort((a, b) => cmp(a, b) != 0 ? cmp(a, b) : a.id.compareTo(b.id));
    return _page(items, cursor, limit, total: true);
  }

  @override
  Future<FeedListing> listing(String id, {GeoPoint? near}) async {
    await _wait();
    final l = _visibleListing(id)..viewsCount += 1;
    return _view(l, near: near);
  }

  @override
  Future<FeedPage<FeedBuyRequest>> buyRequests({
    String? typeId,
    String? city,
    GeoPoint? near,
    FeedSort sort = FeedSort.newest,
    String? cursor,
    int limit = 20,
  }) async {
    await _wait();
    if (sort == FeedSort.nearest && near == null) throw const ApiError(code: 'VALIDATION_FAILED');
    final items =
        [
            for (final r in _requests)
              if (r.status == FeedBuyRequestStatus.open &&
                  (typeId == null || r.type.id == typeId) &&
                  (city == null || r.city == city))
                _requestView(r, near: near),
          ]
          // Nearest: requests without a location sort last.
          ..sort(
            (a, b) => sort == FeedSort.nearest
                ? (a.distanceKm ?? double.infinity).compareTo(b.distanceKm ?? double.infinity)
                : b.createdAt.compareTo(a.createdAt),
          );
    return _page(items, cursor, limit, total: true);
  }

  @override
  Future<FeedBuyRequest> buyRequest(String id) async {
    await _wait();
    return _requestView(_visibleRequest(id));
  }

  // ---- signed in

  @override
  Future<FeedListingDetail> listingDetail(String id, {GeoPoint? near}) async {
    await _wait();
    final own = _listings.where((l) => l.id == id && l.sellerId == meId && l.status != FeedListingStatus.deleted);
    final l = own.firstOrNull ?? (_visibleListing(id)..viewsCount += 1);
    final mine = l.sellerId == meId;
    return FeedListingDetail(
      _view(l, near: near, owner: mine, phone: true),
      isMine: mine,
      canChat: !mine && l.status == FeedListingStatus.active,
    );
  }

  @override
  Future<FeedBuyRequestDetail> buyRequestDetail(String id) async {
    await _wait();
    final own = _requests.where((r) => r.id == id && r.requesterId == meId).firstOrNull;
    final r = own ?? _visibleRequest(id);
    final mine = own != null;
    return FeedBuyRequestDetail(
      _requestView(r, owner: mine),
      isMine: mine,
      canRespond: sellerStatus == FeedSellerStatus.approved && !mine && r.status == FeedBuyRequestStatus.open,
    );
  }

  @override
  Future<FeedMe> me() async {
    await _wait();
    final seller = sellerStatus == FeedSellerStatus.approved || sellerStatus == FeedSellerStatus.banned;
    int count(FeedListingStatus s) => seller ? _listings.where((l) => l.sellerId == meId && l.status == s).length : 0;
    return FeedMe(
      sellerStatus: sellerStatus,
      application: _application,
      listingCounts: FeedListingCounts(
        active: count(FeedListingStatus.active),
        paused: count(FeedListingStatus.paused),
        expired: count(FeedListingStatus.expired),
        removed: count(FeedListingStatus.removed),
      ),
      maxActiveListings: maxActiveListings,
      feedBanned: sellerStatus == FeedSellerStatus.banned,
    );
  }

  @override
  Future<FeedSellerApplication> apply(FeedApplicationDraft draft) async {
    await _wait();
    switch (sellerStatus) {
      case FeedSellerStatus.banned:
        throw const ApiError(code: 'FEED_BANNED');
      case FeedSellerStatus.approved:
        throw const ApiError(code: 'FEED_ALREADY_SELLER');
      case FeedSellerStatus.pending:
        return _application!;
      case FeedSellerStatus.none || FeedSellerStatus.rejected || FeedSellerStatus.unknown:
        final cr = draft.crNumber;
        if (draft.businessName.trim().length < 2 ||
            draft.city.trim().length < 2 ||
            draft.typeIds.isEmpty ||
            (cr != null && !RegExp(r'^\d{10}$').hasMatch(cr))) {
          throw const ApiError(code: 'VALIDATION_FAILED');
        }
        sellerStatus = FeedSellerStatus.pending;
        return _application = FeedSellerApplication(
          id: _id('app'),
          businessName: draft.businessName.trim(),
          crNumber: cr,
          city: draft.city.trim(),
          types: [for (final id in draft.typeIds) _type(id)],
          documentMediaId: draft.documentMediaId,
          notes: draft.notes,
          status: FeedApplicationStatus.pending,
          createdAt: _now,
        );
    }
  }

  @override
  Future<FeedPage<MyFeedListing>> myListings({FeedListingStatus? status, String? cursor, int limit = 20}) async {
    await _wait();
    _assertSeller();
    final rows =
        _listings
            .where(
              (l) =>
                  l.sellerId == meId && (status == null ? l.status != FeedListingStatus.deleted : l.status == status),
            )
            .toList()
          ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return _page([for (final l in rows) _mine(l)], cursor, limit);
  }

  @override
  Future<MyFeedListing> myListing(String id) async {
    await _wait();
    _assertSeller();
    return _mine(_myRow(id));
  }

  void _write(_Listing l, FeedListingDraft d) {
    if (d.title.trim().length < 3 ||
        d.title.trim().length > 80 ||
        d.imageMediaIds.isEmpty ||
        d.imageMediaIds.length > 5 ||
        d.quantity < 1 ||
        d.priceHalalasPerUnit < 1) {
      throw const ApiError(code: 'VALIDATION_FAILED');
    }
    l
      ..type = _type(d.typeId)
      ..title = d.title.trim()
      ..description = d.description
      ..quantity = d.quantity
      ..minOrderQuantity = d.minOrderQuantity
      ..unit = d.unit
      ..unitWeightKg = d.unit.hasWeight ? d.unitWeightKg : null
      ..price = d.priceHalalasPerUnit
      ..city = d.city
      ..location = d.location
      ..images = [
        for (final id in d.imageMediaIds)
          FeedImage(mediaId: id, url: _media[id] ?? 'https://media.jazla-sa.com/feed/listing/$id.webp'),
      ]
      ..deliveryAvailable = d.deliveryAvailable
      ..deliveryNotes = d.deliveryAvailable ? d.deliveryNotes : null
      ..updatedAt = _now;
  }

  @override
  Future<MyFeedListing> createListing(FeedListingDraft draft, {required String idempotencyKey}) async {
    await _wait();
    _assertSeller();
    if (_listingKeys[idempotencyKey] case (final d, final id)) {
      if (d != draft) throw const ApiError(code: 'IDEMPOTENCY_KEY_REUSED');
      return _mine(_myRow(id));
    }
    _checkLimit();
    final t = _now;
    final l = _Listing(
      id: _id('l'),
      sellerId: meId,
      type: _type(draft.typeId),
      title: '',
      quantity: 0,
      unit: draft.unit,
      price: 0,
      city: '',
      location: draft.location,
      images: const [],
      createdAt: t,
      expiresAt: t.add(const Duration(days: listingDays)),
    );
    _write(l, draft);
    _listings.add(l);
    _listingKeys[idempotencyKey] = (draft, l.id);
    return _mine(l);
  }

  @override
  Future<MyFeedListing> updateListing(String id, FeedListingDraft draft) async {
    await _wait();
    _assertSeller();
    final l = _myRow(id);
    if (!_actions(l.status).contains(FeedListingAction.edit)) _notAllowed(l.status, FeedListingAction.edit);
    _write(l, draft);
    return _mine(l);
  }

  @override
  Future<MyFeedListing> pauseListing(String id) async {
    await _wait();
    _assertSeller();
    final l = _myRow(id);
    switch (l.status) {
      case FeedListingStatus.active:
        l.status = FeedListingStatus.paused;
      case FeedListingStatus.paused:
        break; // no-op
      case FeedListingStatus.expired ||
          FeedListingStatus.removed ||
          FeedListingStatus.deleted ||
          FeedListingStatus.unknown:
        _notAllowed(l.status, FeedListingAction.pause);
    }
    return _mine(l);
  }

  @override
  Future<MyFeedListing> resumeListing(String id) async {
    await _wait();
    _assertSeller();
    final l = _myRow(id);
    switch (l.status) {
      case FeedListingStatus.paused:
        // This one is already counted among the live ones.
        if (_liveCount > maxActiveListings) {
          throw const ApiError(code: 'FEED_LISTING_LIMIT', details: {'max': maxActiveListings});
        }
        l.status = FeedListingStatus.active;
      case FeedListingStatus.active:
        break; // no-op
      case FeedListingStatus.expired ||
          FeedListingStatus.removed ||
          FeedListingStatus.deleted ||
          FeedListingStatus.unknown:
        _notAllowed(l.status, FeedListingAction.resume);
    }
    return _mine(l);
  }

  @override
  Future<MyFeedListing> renewListing(String id) async {
    await _wait();
    _assertSeller();
    final l = _myRow(id);
    switch (l.status) {
      case FeedListingStatus.active || FeedListingStatus.paused:
        break;
      case FeedListingStatus.expired:
        _checkLimit();
        l.status = FeedListingStatus.active;
      case FeedListingStatus.removed || FeedListingStatus.deleted || FeedListingStatus.unknown:
        _notAllowed(l.status, FeedListingAction.renew);
    }
    l.expiresAt = _now.add(const Duration(days: listingDays));
    return _mine(l);
  }

  @override
  Future<MyFeedListing> deleteListing(String id) async {
    await _wait();
    _assertSeller();
    final l = _myRow(id);
    switch (l.status) {
      case FeedListingStatus.active || FeedListingStatus.paused || FeedListingStatus.expired:
        l.status = FeedListingStatus.deleted;
      case FeedListingStatus.deleted:
        break; // no-op
      case FeedListingStatus.removed || FeedListingStatus.unknown:
        _notAllowed(l.status, FeedListingAction.delete);
    }
    return _mine(l);
  }

  @override
  Future<MyFeedBuyRequest> createBuyRequest(FeedBuyRequestDraft draft, {required String idempotencyKey}) async {
    await _wait();
    if (sellerStatus == FeedSellerStatus.banned) throw const ApiError(code: 'FEED_BANNED');
    if (_requestKeys[idempotencyKey] case (final d, final id)) {
      if (d != draft) throw const ApiError(code: 'IDEMPOTENCY_KEY_REUSED');
      return _myRequest(_requests.firstWhere((r) => r.id == id));
    }
    if (draft.quantity < 1) throw const ApiError(code: 'VALIDATION_FAILED');
    final open = _requests.where((r) => r.requesterId == meId && r.status == FeedBuyRequestStatus.open).length;
    if (open >= maxOpenBuyRequests) {
      throw const ApiError(code: 'FEED_BUY_REQUEST_LIMIT', details: {'max': maxOpenBuyRequests});
    }
    final t = _now;
    var expires = t.add(const Duration(days: buyRequestDays));
    if (draft.neededBy case final day?) {
      // The end of the Riyadh day (UTC+3, no DST).
      final end = DateTime.parse('${day}T23:59:59.000+03:00').toUtc();
      if (end.isBefore(expires)) expires = end;
    }
    final r = _BuyRequest(
      id: _id('r'),
      requesterId: meId,
      requesterFirstName: 'عبدالله',
      type: _type(draft.typeId),
      quantity: draft.quantity,
      unit: draft.unit,
      unitWeightKg: draft.unit.hasWeight ? draft.unitWeightKg : null,
      budget: draft.budgetHalalasPerUnit,
      city: draft.city,
      location: draft.location,
      neededBy: draft.neededBy,
      notes: draft.notes,
      createdAt: t,
      expiresAt: expires,
    );
    _requests.add(r);
    _requestKeys[idempotencyKey] = (draft, r.id);
    return _myRequest(r);
  }

  @override
  Future<FeedPage<MyFeedBuyRequest>> myBuyRequests({
    FeedBuyRequestStatus? status,
    String? cursor,
    int limit = 20,
  }) async {
    await _wait();
    final rows = _requests.where((r) => r.requesterId == meId && (status == null || r.status == status)).toList()
      ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return _page([for (final r in rows) _myRequest(r)], cursor, limit);
  }

  @override
  Future<MyFeedBuyRequest> closeBuyRequest(String id) async {
    await _wait();
    final r = _requests.firstWhere(
      (r) => r.id == id && r.requesterId == meId,
      orElse: () => throw const ApiError(code: 'NOT_FOUND'),
    );
    switch (r.status) {
      case FeedBuyRequestStatus.open:
        r.status = FeedBuyRequestStatus.closed;
      case FeedBuyRequestStatus.closed:
        break; // no-op
      case FeedBuyRequestStatus.expired || FeedBuyRequestStatus.removed || FeedBuyRequestStatus.unknown:
        throw ApiError(
          code: 'FEED_BUY_REQUEST_ACTION_NOT_ALLOWED',
          details: {'status': r.status.code, 'action': FeedBuyRequestAction.close.code},
        );
    }
    return _myRequest(r);
  }

  @override
  Future<FeedConversation> respond(String requestId) async {
    await _wait();
    _assertSeller();
    FeedConversation conversation(String id) =>
        FeedConversation(id: id, contextType: 'feed_buy_request', contextId: requestId);
    if (_responses[requestId] case final id?) return conversation(id);
    final r = _requests.where((r) => r.id == requestId).firstOrNull;
    if (r == null || r.status == FeedBuyRequestStatus.removed) {
      throw const ApiError(code: FeedNotFoundReason.buyRequestNotFound, details: {'reason': null});
    }
    if (r.status != FeedBuyRequestStatus.open) {
      throw ApiError(code: 'FEED_BUY_REQUEST_CLOSED', details: {'status': r.status.code});
    }
    if (r.requesterId == meId) throw const ApiError(code: 'CONVERSATION_SELF');
    r.responsesCount += 1;
    return conversation(_responses[requestId] = _id('conv'));
  }

  Future<String> _upload(String path) async {
    await _wait();
    final id = _id('media');
    _media[id] = path;
    return id;
  }

  @override
  Future<String> uploadListingImage(String path) => _upload(path);

  @override
  Future<String> uploadSellerDocument(String path) => _upload(path);
}
