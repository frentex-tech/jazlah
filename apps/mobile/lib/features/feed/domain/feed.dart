/// The feed marketplace «سوق الأعلاف» (FED, docs/contracts/v11-part4/feed.md; moderation in moderation.md).
/// Money is integer halalas as the seller entered it: no VAT, no fee, no payment. Every enum reads an unknown API
/// value as its `unknown` member (or null where the field is optional), never a throw, so a newer server can't break
/// the app.
library;

import 'package:flutter/foundation.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';

/// `bale | ton | kg | bag` (D-2). Only bale and bag carry `unitWeightKg`.
enum FeedUnit {
  bale('bale'),
  ton('ton'),
  kg('kg'),
  bag('bag'),
  unknown('');

  const FeedUnit(this.code);

  final String code;

  bool get hasWeight => this == bale || this == bag;

  static FeedUnit from(String? code) => values.firstWhere((v) => v.code == code, orElse: () => unknown);
}

/// §2.2.
enum FeedListingStatus {
  active('active'),
  paused('paused'),
  expired('expired'),
  removed('removed'),
  deleted('deleted'),
  unknown('');

  const FeedListingStatus(this.code);

  final String code;

  static FeedListingStatus from(String? code) => values.firstWhere((v) => v.code == code, orElse: () => unknown);
}

/// §2.3.
enum FeedBuyRequestStatus {
  open('open'),
  closed('closed'),
  expired('expired'),
  removed('removed'),
  unknown('');

  const FeedBuyRequestStatus(this.code);

  final String code;

  static FeedBuyRequestStatus from(String? code) => values.firstWhere((v) => v.code == code, orElse: () => unknown);
}

/// `GET /customer/feed/me` → `sellerStatus` (§2.1); `banned` wins over every other value (moderation.md §5.1).
enum FeedSellerStatus {
  none('none'),
  pending('pending'),
  rejected('rejected'),
  approved('approved'),
  banned('banned'),
  unknown('');

  const FeedSellerStatus(this.code);

  final String code;

  static FeedSellerStatus from(String? code) => values.firstWhere((v) => v.code == code, orElse: () => unknown);
}

/// `FeedSellerApplication.status`.
enum FeedApplicationStatus {
  pending('pending'),
  approved('approved'),
  rejected('rejected'),
  unknown('');

  const FeedApplicationStatus(this.code);

  final String code;

  static FeedApplicationStatus from(String? code) => values.firstWhere((v) => v.code == code, orElse: () => unknown);
}

/// The owner's buttons on a listing (`allowedActions`, in this order). The client shows only these.
enum FeedListingAction {
  edit('edit'),
  pause('pause'),
  resume('resume'),
  renew('renew'),
  delete('delete');

  const FeedListingAction(this.code);

  final String code;

  /// Unknown actions are dropped.
  static List<FeedListingAction> fromAll(Iterable<String> codes) => [
    for (final c in codes) ?values.where((v) => v.code == c).firstOrNull,
  ];
}

enum FeedBuyRequestAction {
  edit('edit'),
  close('close');

  const FeedBuyRequestAction(this.code);

  final String code;

  static List<FeedBuyRequestAction> fromAll(Iterable<String> codes) => [
    for (final c in codes) ?values.where((v) => v.code == c).firstOrNull,
  ];
}

/// `rejectionReasonCode` of a seller application (moderation.md §3.5).
enum FeedRejectionReason {
  incompleteInfo('incomplete_info'),
  invalidRegistration('invalid_registration'),
  notFeedBusiness('not_feed_business'),
  other('other'),
  unknown('');

  const FeedRejectionReason(this.code);

  final String code;

  /// Null when no code was sent.
  static FeedRejectionReason? from(String? code) =>
      code == null ? null : values.firstWhere((v) => v.code == code, orElse: () => unknown);
}

/// `removedReasonCode` of a listing or buy request (moderation.md §3.5).
enum FeedRemovalReason {
  prohibitedItem('prohibited_item'),
  misleading('misleading'),
  offensiveContent('offensive_content'),
  fraud('fraud'),
  duplicate('duplicate'),
  other('other'),
  unknown('');

  const FeedRemovalReason(this.code);

  final String code;

  static FeedRemovalReason? from(String? code) =>
      code == null ? null : values.firstWhere((v) => v.code == code, orElse: () => unknown);
}

/// `details.reason` of `404 FEED_LISTING_NOT_FOUND` / `FEED_BUY_REQUEST_NOT_FOUND`: removed/deleted → the Figma
/// «محذوف» state, expired/paused/closed → «الإعلان غير متاح», never an error screen.
enum FeedNotFoundReason {
  expired('expired'),
  paused('paused'),
  closed('closed'),
  removed('removed'),
  deleted('deleted'),
  sellerBanned('seller_banned'),
  unknown('');

  const FeedNotFoundReason(this.code);

  final String code;

  static const listingNotFound = 'FEED_LISTING_NOT_FOUND';
  static const buyRequestNotFound = 'FEED_BUY_REQUEST_NOT_FOUND';

  /// Whether [error] is a feed "not visible" answer.
  static bool matches(Object? error) =>
      error is ApiError && (error.code == listingNotFound || error.code == buyRequestNotFound);

  /// The reason of a feed not-found [error]; null for other errors and for an unknown id (`reason: null`).
  static FeedNotFoundReason? of(Object? error) {
    if (!matches(error)) return null;
    final details = (error! as ApiError).details;
    final reason = details is Map ? details['reason'] : null;
    return reason is String ? values.firstWhere((v) => v.code == reason, orElse: () => unknown) : null;
  }
}

/// `sort` of the browse list; the board takes `newest` or `nearest` only. `nearest` needs `near`.
enum FeedSort {
  newest('newest'),
  nearest('nearest'),
  priceAsc('price_asc'),
  priceDesc('price_desc');

  const FeedSort(this.code);

  final String code;
}

/// §3.1. [sortOrder] is 0 where the API sends the short type (inside a listing, a request or an application).
@immutable
class FeedType {
  const FeedType({required this.id, required this.code, required this.name, this.sortOrder = 0});

  final String id;
  final String code;
  final LocalizedText name;
  final int sortOrder;
}

@immutable
class FeedImage {
  const FeedImage({required this.mediaId, required this.url});

  final String mediaId;
  final String url;
}

/// The listing's seller (§3.2). [phone] (E.164) only in the signed-in detail (§3.3). No avatar: the client shows
/// initials (D-11), and always «بائع معتمد».
@immutable
class FeedSeller {
  const FeedSeller({required this.id, required this.name, required this.city, required this.sellerSince, this.phone});

  final String id;
  final String name;
  final String city;

  /// UTC; «عضو منذ مارس 2026».
  final DateTime sellerSince;
  final String? phone;
}

/// `FeedListing` (§3.2), public browse and detail. Owner and viewer extras wrap it ([MyFeedListing],
/// [FeedListingDetail]).
@immutable
class FeedListing {
  const FeedListing({
    required this.id,
    required this.type,
    required this.title,
    required this.quantity,
    required this.unit,
    required this.priceHalalasPerUnit,
    required this.city,
    required this.location,
    required this.images,
    required this.deliveryAvailable,
    required this.status,
    required this.expiresAt,
    required this.seller,
    required this.createdAt,
    required this.updatedAt,
    this.description,
    this.minOrderQuantity,
    this.unitWeightKg,
    this.pricePerKgHalalas,
    this.distanceKm,
    this.deliveryNotes,
  });

  final String id;
  final FeedType type;
  final String title;
  final String? description;
  final int quantity;
  final int? minOrderQuantity;
  final FeedUnit unit;

  /// Bale and bag only (D-2).
  final int? unitWeightKg;
  final int priceHalalasPerUnit;

  /// Null for a bale or bag with no weight.
  final int? pricePerKgHalalas;
  final String city;

  /// Rounded to 2 decimals for others (D-5); exact for the owner.
  final GeoPoint location;

  /// Only with `near`; hide when null.
  final double? distanceKm;

  /// 1–5, the first is the cover.
  final List<FeedImage> images;
  final bool deliveryAvailable;
  final String? deliveryNotes;
  final FeedListingStatus status;

  /// UTC.
  final DateTime expiresAt;
  final FeedSeller seller;

  /// UTC.
  final DateTime createdAt;
  final DateTime updatedAt;
}

/// `FeedListingDetail` (§3.3): the signed-in viewer's. The phone is in `listing.seller.phone`.
@immutable
class FeedListingDetail {
  const FeedListingDetail(
    this.listing, {
    required this.isMine,
    required this.canChat,
    this.blockedByMe = false,
    this.blockedMe = false,
  });

  final FeedListing listing;
  final bool isMine;

  /// «ابدأ محادثة» shows only when true.
  final bool canChat;

  /// The Figma blocked state with «إلغاء الحظر».
  final bool blockedByMe;
  final bool blockedMe;
}

/// `MyFeedListing` (§3.4): the owner's, exact location, no distance.
@immutable
class MyFeedListing {
  const MyFeedListing(
    this.listing, {
    required this.viewsCount,
    required this.conversationsCount,
    required this.allowedActions,
    this.removedReasonCode,
    this.removedNote,
  });

  final FeedListing listing;
  final int viewsCount;
  final int conversationsCount;
  final List<FeedListingAction> allowedActions;

  /// Set when `removed`.
  final FeedRemovalReason? removedReasonCode;
  final String? removedNote;
}

/// `FeedBuyRequest` (§3.5), the public board and detail. The card title is built by the client:
/// «مطلوب {quantity} {unit} {type}».
@immutable
class FeedBuyRequest {
  const FeedBuyRequest({
    required this.id,
    required this.type,
    required this.quantity,
    required this.unit,
    required this.city,
    required this.status,
    required this.expiresAt,
    required this.responsesCount,
    required this.createdAt,
    this.unitWeightKg,
    this.budgetHalalasPerUnit,
    this.location,
    this.distanceKm,
    this.neededBy,
    this.notes,
    this.requesterFirstName,
  });

  final String id;
  final FeedType type;
  final int quantity;
  final FeedUnit unit;
  final int? unitWeightKg;
  final int? budgetHalalasPerUnit;
  final String city;
  final GeoPoint? location;
  final double? distanceKm;

  /// A Riyadh day, `yyyy-MM-dd`.
  final String? neededBy;
  final String? notes;
  final FeedBuyRequestStatus status;
  final DateTime expiresAt;

  /// Distinct responding sellers.
  final int responsesCount;

  /// `requester.firstName` (D-4); null → «عميل جزلة».
  final String? requesterFirstName;
  final DateTime createdAt;
}

/// `FeedBuyRequestDetail` (§3.6).
@immutable
class FeedBuyRequestDetail {
  const FeedBuyRequestDetail(
    this.request, {
    required this.isMine,
    required this.canRespond,
    this.blockedByMe = false,
    this.blockedMe = false,
  });

  final FeedBuyRequest request;
  final bool isMine;

  /// «أرسل عرضك» shows only when true.
  final bool canRespond;
  final bool blockedByMe;
  final bool blockedMe;
}

/// `MyFeedBuyRequest` (§3.7).
@immutable
class MyFeedBuyRequest {
  const MyFeedBuyRequest(this.request, {required this.allowedActions, this.removedReasonCode, this.removedNote});

  final FeedBuyRequest request;
  final List<FeedBuyRequestAction> allowedActions;
  final FeedRemovalReason? removedReasonCode;
  final String? removedNote;
}

/// `FeedSellerApplication` (§3.8).
@immutable
class FeedSellerApplication {
  const FeedSellerApplication({
    required this.id,
    required this.businessName,
    required this.city,
    required this.types,
    required this.status,
    required this.createdAt,
    this.crNumber,
    this.documentMediaId,
    this.notes,
    this.rejectionReasonCode,
    this.rejectionNote,
    this.decidedAt,
  });

  final String id;
  final String businessName;
  final String? crNumber;
  final String city;
  final List<FeedType> types;
  final String? documentMediaId;
  final String? notes;
  final FeedApplicationStatus status;
  final FeedRejectionReason? rejectionReasonCode;
  final String? rejectionNote;
  final DateTime createdAt;
  final DateTime? decidedAt;
}

/// The «إعلاناتي» tab counts; all zeros for a non-seller.
@immutable
class FeedListingCounts {
  const FeedListingCounts({this.active = 0, this.paused = 0, this.expired = 0, this.removed = 0});

  final int active;
  final int paused;
  final int expired;
  final int removed;

  int of(FeedListingStatus status) => switch (status) {
    FeedListingStatus.active => active,
    FeedListingStatus.paused => paused,
    FeedListingStatus.expired => expired,
    FeedListingStatus.removed => removed,
    _ => 0,
  };
}

/// `GET /customer/feed/me` (§4.3, plus `feedBanned` from moderation.md §5.1).
@immutable
class FeedMe {
  const FeedMe({
    required this.sellerStatus,
    required this.listingCounts,
    required this.maxActiveListings,
    this.application,
    this.feedBanned = false,
    bool? isSeller,
  }) : isSeller = isSeller ?? sellerStatus == FeedSellerStatus.approved;

  final FeedSellerStatus sellerStatus;

  /// The latest application, or null.
  final FeedSellerApplication? application;
  final FeedListingCounts listingCounts;
  final int maxActiveListings;

  /// Hides post and respond; `sellerStatus` then reads `banned`.
  final bool feedBanned;

  /// An approved seller, banned or not (`/feed/me` `isSeller`).
  final bool isSeller;
}

/// A keyset page. [totalCount] only on the public lists (it feeds «عرض 24 إعلانًا»).
class FeedPage<T> extends CatalogPage<T> {
  const FeedPage(super.items, super.nextCursor, {this.totalCount});

  final int? totalCount;
}

/// The answer of «أرسل عرضك» (respond): the conversation chat opens.
@immutable
class FeedConversation {
  const FeedConversation({required this.id, required this.contextType, required this.contextId, this.counterpartName});

  final String id;

  /// `feed_buy_request`.
  final String contextType;
  final String contextId;
  final String? counterpartName;
}

const _keep = Object();

/// The browse filters (§4.1). [near] is filled by the providers from the chosen location when null.
@immutable
class FeedListingFilters {
  const FeedListingFilters({
    this.typeId,
    this.city,
    this.priceMin,
    this.priceMax,
    this.deliveryAvailable = false,
    this.q,
    this.near,
    this.sort = FeedSort.newest,
  });

  final String? typeId;
  final String? city;

  /// Halalas per unit, inclusive.
  final int? priceMin;
  final int? priceMax;

  /// Only `true` filters.
  final bool deliveryAvailable;

  /// 2–50 characters.
  final String? q;
  final GeoPoint? near;
  final FeedSort sort;

  bool get isEmpty =>
      typeId == null && city == null && priceMin == null && priceMax == null && !deliveryAvailable && q == null;

  /// Pass null to clear a field; leave it out to keep it.
  FeedListingFilters copyWith({
    Object? typeId = _keep,
    Object? city = _keep,
    Object? priceMin = _keep,
    Object? priceMax = _keep,
    bool? deliveryAvailable,
    Object? q = _keep,
    Object? near = _keep,
    FeedSort? sort,
  }) => FeedListingFilters(
    typeId: identical(typeId, _keep) ? this.typeId : typeId as String?,
    city: identical(city, _keep) ? this.city : city as String?,
    priceMin: identical(priceMin, _keep) ? this.priceMin : priceMin as int?,
    priceMax: identical(priceMax, _keep) ? this.priceMax : priceMax as int?,
    deliveryAvailable: deliveryAvailable ?? this.deliveryAvailable,
    q: identical(q, _keep) ? this.q : q as String?,
    near: identical(near, _keep) ? this.near : near as GeoPoint?,
    sort: sort ?? this.sort,
  );

  List<Object?> get _props => [typeId, city, priceMin, priceMax, deliveryAvailable, q, near, sort];

  @override
  bool operator ==(Object other) => other is FeedListingFilters && listEquals(other._props, _props);

  @override
  int get hashCode => Object.hashAll(_props);
}

/// The body of post (`POST /my/listings`) and edit (`PATCH`, sent whole). [imageMediaIds] come from
/// `uploadListingImage`.
@immutable
class FeedListingDraft {
  const FeedListingDraft({
    required this.typeId,
    required this.title,
    required this.quantity,
    required this.unit,
    required this.priceHalalasPerUnit,
    required this.city,
    required this.location,
    required this.imageMediaIds,
    this.description,
    this.minOrderQuantity,
    this.unitWeightKg,
    this.deliveryAvailable = false,
    this.deliveryNotes,
  });

  final String typeId;
  final String title;
  final String? description;
  final int quantity;
  final int? minOrderQuantity;
  final FeedUnit unit;
  final int? unitWeightKg;
  final int priceHalalasPerUnit;
  final String city;
  final GeoPoint location;
  final List<String> imageMediaIds;
  final bool deliveryAvailable;
  final String? deliveryNotes;

  List<Object?> get _props => [
    typeId,
    title,
    description,
    quantity,
    minOrderQuantity,
    unit,
    unitWeightKg,
    priceHalalasPerUnit,
    city,
    location,
    ...imageMediaIds,
    deliveryAvailable,
    deliveryNotes,
  ];

  @override
  bool operator ==(Object other) => other is FeedListingDraft && listEquals(other._props, _props);

  @override
  int get hashCode => Object.hashAll(_props);
}

/// The body of `POST /my/buy-requests`.
@immutable
class FeedBuyRequestDraft {
  const FeedBuyRequestDraft({
    required this.typeId,
    required this.quantity,
    required this.unit,
    required this.city,
    this.unitWeightKg,
    this.budgetHalalasPerUnit,
    this.location,
    this.neededBy,
    this.notes,
  });

  final String typeId;
  final int quantity;
  final FeedUnit unit;
  final int? unitWeightKg;
  final int? budgetHalalasPerUnit;
  final String city;
  final GeoPoint? location;

  /// A Riyadh day, `yyyy-MM-dd`, today to today + 60.
  final String? neededBy;
  final String? notes;

  List<Object?> get _props => [
    typeId,
    quantity,
    unit,
    unitWeightKg,
    budgetHalalasPerUnit,
    city,
    location,
    neededBy,
    notes,
  ];

  @override
  bool operator ==(Object other) => other is FeedBuyRequestDraft && listEquals(other._props, _props);

  @override
  int get hashCode => Object.hashAll(_props);
}

/// The body of `POST /customer/feed/seller-applications`. [documentMediaId] from `uploadSellerDocument`.
@immutable
class FeedApplicationDraft {
  const FeedApplicationDraft({
    required this.businessName,
    required this.city,
    required this.typeIds,
    this.crNumber,
    this.documentMediaId,
    this.notes,
  });

  final String businessName;

  /// Optional, exactly 10 digits.
  final String? crNumber;
  final String city;
  final List<String> typeIds;
  final String? documentMediaId;
  final String? notes;
}
