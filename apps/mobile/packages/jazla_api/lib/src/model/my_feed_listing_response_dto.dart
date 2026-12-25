//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_listing_image_response_dto.dart';
import 'package:jazla_api/src/model/feed_listing_action.dart';
import 'package:jazla_api/src/model/feed_listing_seller_response_dto.dart';
import 'package:jazla_api/src/model/feed_location_response_dto.dart';
import 'package:jazla_api/src/model/feed_type_ref_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'my_feed_listing_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MyFeedListingResponseDto {
  /// Returns a new [MyFeedListingResponseDto] instance.
  MyFeedListingResponseDto({

    required  this.id,

    required  this.type,

    required  this.title,

    required  this.description,

    required  this.quantity,

    required  this.minOrderQuantity,

    required  this.unit,

    required  this.unitWeightKg,

    required  this.priceHalalasPerUnit,

    required  this.pricePerKgHalalas,

    required  this.city,

    required  this.location,

    required  this.distanceKm,

    required  this.images,

    required  this.deliveryAvailable,

    required  this.deliveryNotes,

    required  this.status,

    required  this.expiresAt,

    required  this.seller,

    required  this.createdAt,

    required  this.updatedAt,

    required  this.viewsCount,

    required  this.conversationsCount,

    required  this.allowedActions,

    required  this.removedReasonCode,

    required  this.removedNote,
  });

      /// The listing (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// Its feed type.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  )


  final FeedTypeRefResponseDto type;



      /// The title as the seller wrote it.
  @JsonKey(
    
    name: r'title',
    required: true,
    includeIfNull: false,
  )


  final String title;



      /// The description, or null.
  @JsonKey(
    
    name: r'description',
    required: true,
    includeIfNull: true,
  )


  final String? description;



      /// Units for sale.
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final int quantity;



      /// The smallest order, or null.
  @JsonKey(
    
    name: r'minOrderQuantity',
    required: true,
    includeIfNull: true,
  )


  final int? minOrderQuantity;



      /// The unit; the client holds its labels and plurals.
  @JsonKey(
    
    name: r'unit',
    required: true,
    includeIfNull: false,
  unknownEnumValue: MyFeedListingResponseDtoUnitEnum.unknownDefaultOpenApi,
  )


  final MyFeedListingResponseDtoUnitEnum unit;



      /// The weight of one bale or bag in kg (D-2); null for ton and kg or when not given.
  @JsonKey(
    
    name: r'unitWeightKg',
    required: true,
    includeIfNull: true,
  )


  final int? unitWeightKg;



      /// The price of one unit in halalas, as the seller set it.
  @JsonKey(
    
    name: r'priceHalalasPerUnit',
    required: true,
    includeIfNull: false,
  )


  final int priceHalalasPerUnit;



      /// The unit price over the unit's weight in kg, rounded half up; null for a bale or bag with no weight.
  @JsonKey(
    
    name: r'pricePerKgHalalas',
    required: true,
    includeIfNull: true,
  )


  final int? pricePerKgHalalas;



      /// The city.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: false,
  )


  final String city;



      /// Where the feed is: rounded to 2 decimals here (D-5), exact for the owner.
  @JsonKey(
    
    name: r'location',
    required: true,
    includeIfNull: false,
  )


  final FeedLocationResponseDto location;



      /// Kilometres from `near` to the exact point, to 0.1; null without `near` (always null for the owner).
  @JsonKey(
    
    name: r'distanceKm',
    required: true,
    includeIfNull: true,
  )


  final num? distanceKm;



      /// 1 to 5 photos in the seller's order; the first is the cover.
  @JsonKey(
    
    name: r'images',
    required: true,
    includeIfNull: false,
  )


  final List<FeedListingImageResponseDto> images;



      /// Whether the seller delivers.
  @JsonKey(
    
    name: r'deliveryAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool deliveryAvailable;



      /// Delivery notes, or null.
  @JsonKey(
    
    name: r'deliveryNotes',
    required: true,
    includeIfNull: true,
  )


  final String? deliveryNotes;



      /// The status as of now (feed.md §2.2, D-7); always `active` in browse and the public detail.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: MyFeedListingResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final MyFeedListingResponseDtoStatusEnum status;



      /// When the listing ends unless renewed.
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime expiresAt;



      /// The seller (always approved: the client shows «بائع معتمد»).
  @JsonKey(
    
    name: r'seller',
    required: true,
    includeIfNull: false,
  )


  final FeedListingSellerResponseDto seller;



      /// When it was posted; a renew does not change it (D-8).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// When it last changed.
  @JsonKey(
    
    name: r'updatedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime updatedAt;



      /// Reads of the public and signed-in detail by others; approximate.
  @JsonKey(
    
    name: r'viewsCount',
    required: true,
    includeIfNull: false,
  )


  final int viewsCount;



      /// Conversations on the listing with at least one message («6 محادثات»).
  @JsonKey(
    
    name: r'conversationsCount',
    required: true,
    includeIfNull: false,
  )


  final int conversationsCount;



      /// The buttons to show, in this order; no-ops are left out.
  @JsonKey(
    
    name: r'allowedActions',
    required: true,
    includeIfNull: false,
  )


  final List<FeedListingAction> allowedActions;



      /// Why an admin removed it (moderation.md §3.5), while `removed`.
  @JsonKey(
    
    name: r'removedReasonCode',
    required: true,
    includeIfNull: true,
  )


  final String? removedReasonCode;



      /// The admin's note, while `removed`.
  @JsonKey(
    
    name: r'removedNote',
    required: true,
    includeIfNull: true,
  )


  final String? removedNote;





    @override
    bool operator ==(Object other) => identical(this, other) || other is MyFeedListingResponseDto &&
      other.id == id &&
      other.type == type &&
      other.title == title &&
      other.description == description &&
      other.quantity == quantity &&
      other.minOrderQuantity == minOrderQuantity &&
      other.unit == unit &&
      other.unitWeightKg == unitWeightKg &&
      other.priceHalalasPerUnit == priceHalalasPerUnit &&
      other.pricePerKgHalalas == pricePerKgHalalas &&
      other.city == city &&
      other.location == location &&
      other.distanceKm == distanceKm &&
      other.images == images &&
      other.deliveryAvailable == deliveryAvailable &&
      other.deliveryNotes == deliveryNotes &&
      other.status == status &&
      other.expiresAt == expiresAt &&
      other.seller == seller &&
      other.createdAt == createdAt &&
      other.updatedAt == updatedAt &&
      other.viewsCount == viewsCount &&
      other.conversationsCount == conversationsCount &&
      other.allowedActions == allowedActions &&
      other.removedReasonCode == removedReasonCode &&
      other.removedNote == removedNote;

    @override
    int get hashCode =>
        id.hashCode +
        type.hashCode +
        title.hashCode +
        (description == null ? 0 : description.hashCode) +
        quantity.hashCode +
        (minOrderQuantity == null ? 0 : minOrderQuantity.hashCode) +
        unit.hashCode +
        (unitWeightKg == null ? 0 : unitWeightKg.hashCode) +
        priceHalalasPerUnit.hashCode +
        (pricePerKgHalalas == null ? 0 : pricePerKgHalalas.hashCode) +
        city.hashCode +
        location.hashCode +
        (distanceKm == null ? 0 : distanceKm.hashCode) +
        images.hashCode +
        deliveryAvailable.hashCode +
        (deliveryNotes == null ? 0 : deliveryNotes.hashCode) +
        status.hashCode +
        expiresAt.hashCode +
        seller.hashCode +
        createdAt.hashCode +
        updatedAt.hashCode +
        viewsCount.hashCode +
        conversationsCount.hashCode +
        allowedActions.hashCode +
        (removedReasonCode == null ? 0 : removedReasonCode.hashCode) +
        (removedNote == null ? 0 : removedNote.hashCode);

  factory MyFeedListingResponseDto.fromJson(Map<String, dynamic> json) => _$MyFeedListingResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$MyFeedListingResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The unit; the client holds its labels and plurals.
enum MyFeedListingResponseDtoUnitEnum {
    /// The unit; the client holds its labels and plurals.
@JsonValue(r'bale')
bale(r'bale'),
    /// The unit; the client holds its labels and plurals.
@JsonValue(r'ton')
ton(r'ton'),
    /// The unit; the client holds its labels and plurals.
@JsonValue(r'kg')
kg(r'kg'),
    /// The unit; the client holds its labels and plurals.
@JsonValue(r'bag')
bag(r'bag'),
    /// The unit; the client holds its labels and plurals.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const MyFeedListingResponseDtoUnitEnum(this.value);

final String value;

@override
String toString() => value;
}


/// The status as of now (feed.md §2.2, D-7); always `active` in browse and the public detail.
enum MyFeedListingResponseDtoStatusEnum {
    /// The status as of now (feed.md §2.2, D-7); always `active` in browse and the public detail.
@JsonValue(r'active')
active(r'active'),
    /// The status as of now (feed.md §2.2, D-7); always `active` in browse and the public detail.
@JsonValue(r'paused')
paused(r'paused'),
    /// The status as of now (feed.md §2.2, D-7); always `active` in browse and the public detail.
@JsonValue(r'expired')
expired(r'expired'),
    /// The status as of now (feed.md §2.2, D-7); always `active` in browse and the public detail.
@JsonValue(r'removed')
removed(r'removed'),
    /// The status as of now (feed.md §2.2, D-7); always `active` in browse and the public detail.
@JsonValue(r'deleted')
deleted(r'deleted'),
    /// The status as of now (feed.md §2.2, D-7); always `active` in browse and the public detail.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const MyFeedListingResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


