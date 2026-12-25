import 'package:jazla_api/jazla_api.dart' as api;
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/media/media_upload.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/feed/data/feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';

/// The feed routes of FED-API (#149, feed.md §4.1–§4.5) on the generated client.
class ApiFeedRepository implements FeedRepository {
  ApiFeedRepository(api.JazlaApi client)
    : _public = client.getPublicFeedApi(),
      _customer = client.getCustomerFeedApi(),
      _images = MediaUploader(client, api.RequestCustomerUploadDtoPurposeEnum.feedPeriodListingImage),
      _documents = MediaUploader(client, api.RequestCustomerUploadDtoPurposeEnum.feedPeriodSellerDocument);

  final api.PublicFeedApi _public;
  final api.CustomerFeedApi _customer;
  final MediaUploader _images;
  final MediaUploader _documents;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  @override
  Future<List<FeedType>> types() => _call(() async {
    final res = (await _public.publicListFeedTypes()).data!;
    return [
      for (final t in res.items) FeedType(id: t.id, code: t.code, name: _text(t.name), sortOrder: t.sortOrder),
    ];
  });

  @override
  Future<List<String>> cities() => _call(() async => (await _public.publicListFeedCities()).data!.cities);

  @override
  Future<FeedPage<FeedListing>> listings(FeedListingFilters filters, {String? cursor, int limit = 20}) =>
      _call(() async {
        final res = (await _public.publicListFeedListings(
          typeId: filters.typeId,
          city: filters.city,
          priceMin: filters.priceMin,
          priceMax: filters.priceMax,
          deliveryAvailable: filters.deliveryAvailable ? 'true' : null,
          q: filters.q,
          near: _near(filters.near),
          sort: filters.sort.code,
          cursor: cursor,
          limit: limit,
        )).data!;
        return FeedPage(res.items.map(feedListingFrom).toList(), res.nextCursor, totalCount: res.totalCount);
      });

  @override
  Future<FeedListing> listing(String id, {GeoPoint? near}) =>
      _call(() async => feedListingFrom((await _public.publicGetFeedListing(id: id, near: _near(near))).data!));

  @override
  Future<FeedPage<FeedBuyRequest>> buyRequests({
    String? typeId,
    String? city,
    GeoPoint? near,
    FeedSort sort = FeedSort.newest,
    String? cursor,
    int limit = 20,
  }) => _call(() async {
    final res = (await _public.publicListFeedBuyRequests(
      typeId: typeId,
      city: city,
      near: _near(near),
      // The board sorts by newest or nearest only.
      sort: sort == FeedSort.nearest ? api.FeedBuyRequestSort.nearest : api.FeedBuyRequestSort.newest,
      cursor: cursor,
      limit: limit,
    )).data!;
    return FeedPage(res.items.map(feedBuyRequestFrom).toList(), res.nextCursor, totalCount: res.totalCount.toInt());
  });

  @override
  Future<FeedBuyRequest> buyRequest(String id) =>
      _call(() async => feedBuyRequestFrom((await _public.publicGetFeedBuyRequest(id: id)).data!));

  @override
  Future<FeedListingDetail> listingDetail(String id, {GeoPoint? near}) => _call(() async {
    final d = (await _customer.customerGetFeedListing(id: id, near: _near(near))).data!;
    return FeedListingDetail(
      feedListingFrom(api.FeedListingResponseDto.fromJson(d.toJson()), phone: d.seller.phone),
      isMine: d.isMine,
      canChat: d.canChat,
      blockedByMe: d.blockedByMe,
      blockedMe: d.blockedMe,
    );
  });

  @override
  Future<FeedBuyRequestDetail> buyRequestDetail(String id) => _call(() async {
    final d = (await _customer.customerGetFeedBuyRequest(id: id)).data!;
    return FeedBuyRequestDetail(
      feedBuyRequestFrom(api.FeedBuyRequestResponseDto.fromJson(d.toJson())),
      isMine: d.isMine,
      canRespond: d.canRespond,
      blockedByMe: d.blockedByMe,
      blockedMe: d.blockedMe,
    );
  });

  @override
  Future<FeedMe> me() => _call(() async {
    final m = (await _customer.customerGetFeedMe()).data!;
    final c = m.listingCounts;
    return FeedMe(
      sellerStatus: FeedSellerStatus.from(m.sellerStatus.value),
      application: m.application == null ? null : feedApplicationFrom(m.application!),
      listingCounts: FeedListingCounts(active: c.active, paused: c.paused, expired: c.expired, removed: c.removed),
      maxActiveListings: m.maxActiveListings,
      feedBanned: m.feedBanned,
    );
  });

  @override
  Future<FeedSellerApplication> apply(FeedApplicationDraft draft) => _call(() async {
    final res = await _customer.customerApplyFeedSeller(
      applyFeedSellerDto: api.ApplyFeedSellerDto(
        businessName: draft.businessName,
        crNumber: draft.crNumber,
        city: draft.city,
        typeIds: draft.typeIds,
        documentMediaId: draft.documentMediaId,
        notes: draft.notes,
      ),
    );
    return feedApplicationFrom(res.data!);
  });

  @override
  Future<FeedPage<MyFeedListing>> myListings({FeedListingStatus? status, String? cursor, int limit = 20}) =>
      _call(() async {
        final res = (await _customer.customerListMyFeedListings(
          status: status?.code,
          cursor: cursor,
          limit: limit,
        )).data!;
        return FeedPage(res.items.map(myFeedListingFrom).toList(), res.nextCursor);
      });

  @override
  Future<MyFeedListing> myListing(String id) =>
      _call(() async => myFeedListingFrom((await _customer.customerGetMyFeedListing(id: id)).data!));

  @override
  Future<MyFeedListing> createListing(FeedListingDraft draft, {required String idempotencyKey}) => _call(() async {
    final res = await _customer.customerCreateFeedListing(
      idempotencyKey: idempotencyKey,
      createMyFeedListingDto: api.CreateMyFeedListingDto(
        typeId: draft.typeId,
        title: draft.title,
        description: draft.description,
        quantity: draft.quantity,
        minOrderQuantity: draft.minOrderQuantity,
        unit: _enum(api.CreateMyFeedListingDtoUnitEnum.values, (u) => u.value, draft.unit.code),
        unitWeightKg: draft.unitWeightKg,
        priceHalalasPerUnit: draft.priceHalalasPerUnit,
        city: draft.city,
        location: _location(draft.location),
        imageMediaIds: draft.imageMediaIds,
        deliveryAvailable: draft.deliveryAvailable,
        deliveryNotes: draft.deliveryNotes,
      ),
    );
    return myFeedListingFrom(res.data!);
  });

  @override
  Future<MyFeedListing> updateListing(String id, FeedListingDraft draft) => _call(() async {
    final res = await _customer.customerUpdateMyFeedListing(
      id: id,
      updateMyFeedListingDto: _UpdateListingBody(
        typeId: draft.typeId,
        title: draft.title,
        description: draft.description,
        quantity: draft.quantity,
        minOrderQuantity: draft.minOrderQuantity,
        unit: _enum<api.UpdateMyFeedListingDtoUnitEnum>(
          api.UpdateMyFeedListingDtoUnitEnum.values,
          (u) => u.value,
          draft.unit.code,
        ),
        unitWeightKg: draft.unitWeightKg,
        priceHalalasPerUnit: draft.priceHalalasPerUnit,
        city: draft.city,
        location: _location(draft.location),
        imageMediaIds: draft.imageMediaIds,
        deliveryAvailable: draft.deliveryAvailable,
        deliveryNotes: draft.deliveryNotes,
      ),
    );
    return myFeedListingFrom(res.data!);
  });

  @override
  Future<MyFeedListing> pauseListing(String id) =>
      _call(() async => myFeedListingFrom((await _customer.customerPauseMyFeedListing(id: id)).data!));

  @override
  Future<MyFeedListing> resumeListing(String id) =>
      _call(() async => myFeedListingFrom((await _customer.customerResumeMyFeedListing(id: id)).data!));

  @override
  Future<MyFeedListing> renewListing(String id) =>
      _call(() async => myFeedListingFrom((await _customer.customerRenewMyFeedListing(id: id)).data!));

  @override
  Future<MyFeedListing> deleteListing(String id) =>
      _call(() async => myFeedListingFrom((await _customer.customerDeleteMyFeedListing(id: id)).data!));

  @override
  Future<MyFeedBuyRequest> createBuyRequest(FeedBuyRequestDraft draft, {required String idempotencyKey}) =>
      _call(() async {
        final res = await _customer.customerCreateFeedBuyRequest(
          idempotencyKey: idempotencyKey,
          createFeedBuyRequestDto: _BuyRequestBody(
            draft.neededBy,
            typeId: draft.typeId,
            quantity: draft.quantity,
            unit: _enum(api.FeedUnit.values, (u) => u.value, draft.unit.code),
            unitWeightKg: draft.unitWeightKg,
            budgetHalalasPerUnit: draft.budgetHalalasPerUnit,
            city: draft.city,
            location: draft.location == null ? null : _location(draft.location!),
            notes: draft.notes,
          ),
        );
        return myFeedBuyRequestFrom(res.data!);
      });

  @override
  Future<FeedPage<MyFeedBuyRequest>> myBuyRequests({FeedBuyRequestStatus? status, String? cursor, int limit = 20}) =>
      _call(() async {
        final res = (await _customer.customerListMyFeedBuyRequests(
          status: api.FeedBuyRequestStatus.values.where((s) => s.value == status?.code).firstOrNull,
          cursor: cursor,
          limit: limit,
        )).data!;
        return FeedPage(res.items.map(myFeedBuyRequestFrom).toList(), res.nextCursor);
      });

  @override
  Future<MyFeedBuyRequest> closeBuyRequest(String id) =>
      _call(() async => myFeedBuyRequestFrom((await _customer.customerCloseMyFeedBuyRequest(id: id)).data!));

  @override
  Future<FeedConversation> respond(String requestId) => _call(() async {
    final c = (await _customer.customerRespondToFeedBuyRequest(id: requestId)).data!;
    return FeedConversation(id: c.id, contextType: c.context.type.value, contextId: c.context.id);
  });

  @override
  Future<String> uploadListingImage(String path) => _call(() => _images.upload(path));

  @override
  Future<String> uploadSellerDocument(String path) => _call(() => _documents.upload(path));
}

/// `near=lat,lng` (feed.md §4.1).
String? _near(GeoPoint? p) => p == null ? null : '${p.latitude},${p.longitude}';

api.FeedLocationDto _location(GeoPoint p) => api.FeedLocationDto(latitude: p.latitude, longitude: p.longitude);

GeoPoint _point(api.FeedLocationResponseDto p) => GeoPoint(p.latitude.toDouble(), p.longitude.toDouble());

LocalizedText _text(api.LocalizedTextResponseDto t) => LocalizedText(t.ar, t.en);

FeedType _type(api.FeedTypeRefResponseDto t) => FeedType(id: t.id, code: t.code, name: _text(t.name));

/// The generated value of a domain [code]; the drafts only carry known codes.
T _enum<T>(List<T> values, String Function(T) value, String code) => values.firstWhere((v) => value(v) == code);

/// A Riyadh day `yyyy-MM-dd` of a date-only field (the client reads `format: date` as a DateTime).
String _day(DateTime d) => d.toIso8601String().substring(0, 10);

/// The generated body writes `neededBy` as a full ISO instant, which `IsCalendarDate` rejects; send the day itself.
class _BuyRequestBody extends api.CreateFeedBuyRequestDto {
  _BuyRequestBody(
    this.day, {
    required super.typeId,
    required super.quantity,
    required super.unit,
    required super.city,
    super.unitWeightKg,
    super.budgetHalalasPerUnit,
    super.location,
    super.notes,
  });

  final String? day;

  @override
  Map<String, dynamic> toJson() => {...super.toJson(), 'neededBy': ?day};
}

/// The generated body drops nulls (`includeIfNull: false`), but the edit form sends the whole listing and a null
/// optional field means «clear it» (feed.md): write those nulls explicitly.
class _UpdateListingBody extends api.UpdateMyFeedListingDto {
  _UpdateListingBody({
    super.typeId,
    super.title,
    super.description,
    super.quantity,
    super.minOrderQuantity,
    super.unit,
    super.unitWeightKg,
    super.priceHalalasPerUnit,
    super.city,
    super.location,
    super.imageMediaIds,
    super.deliveryAvailable,
    super.deliveryNotes,
  });

  @override
  Map<String, dynamic> toJson() => {
    ...super.toJson(),
    'description': description,
    'minOrderQuantity': minOrderQuantity,
    'unitWeightKg': unitWeightKg,
    'deliveryNotes': deliveryNotes,
  };
}

/// The public listing; [phone] only from the signed-in detail.
FeedListing feedListingFrom(api.FeedListingResponseDto l, {String? phone}) => FeedListing(
  id: l.id,
  type: _type(l.type),
  title: l.title,
  description: l.description,
  quantity: l.quantity,
  minOrderQuantity: l.minOrderQuantity,
  unit: FeedUnit.from(l.unit.value),
  unitWeightKg: l.unitWeightKg,
  priceHalalasPerUnit: l.priceHalalasPerUnit,
  pricePerKgHalalas: l.pricePerKgHalalas,
  city: l.city,
  location: _point(l.location),
  distanceKm: l.distanceKm?.toDouble(),
  images: [for (final i in l.images) FeedImage(mediaId: i.mediaId, url: i.url)],
  deliveryAvailable: l.deliveryAvailable,
  deliveryNotes: l.deliveryNotes,
  status: FeedListingStatus.from(l.status.value),
  expiresAt: l.expiresAt.toUtc(),
  // The seller fields are null only if the approved application no longer exists.
  seller: FeedSeller(
    id: l.seller.id,
    name: l.seller.name ?? '',
    city: l.seller.city ?? l.city,
    sellerSince: (l.seller.sellerSince ?? l.createdAt).toUtc(),
    phone: phone,
  ),
  createdAt: l.createdAt.toUtc(),
  updatedAt: l.updatedAt.toUtc(),
);

// The three listing (and buy request) DTOs share their fields but no type: the extras are read off the wider DTO
// and the shared part goes through the public one's JSON.
MyFeedListing myFeedListingFrom(api.MyFeedListingResponseDto l) => MyFeedListing(
  feedListingFrom(api.FeedListingResponseDto.fromJson(l.toJson())),
  viewsCount: l.viewsCount,
  conversationsCount: l.conversationsCount,
  allowedActions: FeedListingAction.fromAll(l.allowedActions.map((a) => a.value)),
  removedReasonCode: FeedRemovalReason.from(l.removedReasonCode),
  removedNote: l.removedNote,
);

FeedBuyRequest feedBuyRequestFrom(api.FeedBuyRequestResponseDto r) => FeedBuyRequest(
  id: r.id,
  type: _type(r.type),
  quantity: r.quantity.toInt(),
  unit: FeedUnit.from(r.unit.value),
  unitWeightKg: r.unitWeightKg?.toInt(),
  budgetHalalasPerUnit: r.budgetHalalasPerUnit?.toInt(),
  city: r.city,
  location: r.location == null ? null : _point(r.location!),
  distanceKm: r.distanceKm?.toDouble(),
  neededBy: r.neededBy == null ? null : _day(r.neededBy!),
  notes: r.notes,
  status: FeedBuyRequestStatus.from(r.status.value),
  expiresAt: r.expiresAt.toUtc(),
  responsesCount: r.responsesCount.toInt(),
  requesterFirstName: r.requester.firstName,
  createdAt: r.createdAt.toUtc(),
);

MyFeedBuyRequest myFeedBuyRequestFrom(api.MyFeedBuyRequestResponseDto r) => MyFeedBuyRequest(
  feedBuyRequestFrom(api.FeedBuyRequestResponseDto.fromJson(r.toJson())),
  allowedActions: FeedBuyRequestAction.fromAll(r.allowedActions.map((a) => a.value)),
  removedReasonCode: FeedRemovalReason.from(r.removedReasonCode),
  removedNote: r.removedNote,
);

FeedSellerApplication feedApplicationFrom(api.FeedSellerApplicationResponseDto a) => FeedSellerApplication(
  id: a.id,
  businessName: a.businessName,
  crNumber: a.crNumber,
  city: a.city,
  types: a.types.map(_type).toList(),
  documentMediaId: a.documentMediaId,
  notes: a.notes,
  status: FeedApplicationStatus.from(a.status.value),
  rejectionReasonCode: FeedRejectionReason.from(a.rejectionReasonCode?.value),
  rejectionNote: a.rejectionNote,
  createdAt: a.createdAt.toUtc(),
  decidedAt: a.decidedAt?.toUtc(),
);
