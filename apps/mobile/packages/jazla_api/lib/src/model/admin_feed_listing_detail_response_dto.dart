//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_feed_listing_status.dart';
import 'package:jazla_api/src/model/feed_listing_image_response_dto.dart';
import 'package:jazla_api/src/model/feed_type_ref_response_dto.dart';
import 'package:jazla_api/src/model/feed_post_action.dart';
import 'package:jazla_api/src/model/post_report_response_dto.dart';
import 'package:jazla_api/src/model/moderation_user_response_dto.dart';
import 'package:jazla_api/src/model/admin_feed_listing_seller_detail_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_feed_listing_detail_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminFeedListingDetailResponseDto {
  /// Returns a new [AdminFeedListingDetailResponseDto] instance.
  AdminFeedListingDetailResponseDto({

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

    required  this.images,

    required  this.deliveryAvailable,

    required  this.deliveryNotes,

    required  this.status,

    required  this.expiresAt,

    required  this.openReports,

    required  this.removedAt,

    required  this.removedReasonCode,

    required  this.removedNote,

    required  this.createdAt,

    required  this.updatedAt,

    required  this.seller,

    required  this.removedBy,

    required  this.reports,

    required  this.allowedActions,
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



      /// Its title.
  @JsonKey(
    
    name: r'title',
    required: true,
    includeIfNull: false,
  )


  final String title;



      /// Its description; null when none.
  @JsonKey(
    
    name: r'description',
    required: true,
    includeIfNull: true,
  )


  final String? description;



      /// The quantity on offer, in `unit`.
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final num quantity;



      /// The smallest order, in `unit`; null when none.
  @JsonKey(
    
    name: r'minOrderQuantity',
    required: true,
    includeIfNull: true,
  )


  final num? minOrderQuantity;



      /// The unit (feed.md D-2); the client holds its labels.
  @JsonKey(
    
    name: r'unit',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdminFeedListingDetailResponseDtoUnitEnum.unknownDefaultOpenApi,
  )


  final AdminFeedListingDetailResponseDtoUnitEnum unit;



      /// The weight of one unit in kg; null when not given.
  @JsonKey(
    
    name: r'unitWeightKg',
    required: true,
    includeIfNull: true,
  )


  final num? unitWeightKg;



      /// The price per unit in halalas, as the seller entered it.
  @JsonKey(
    
    name: r'priceHalalasPerUnit',
    required: true,
    includeIfNull: false,
  )


  final int priceHalalasPerUnit;



      /// The price per kg in halalas; null without a unit weight.
  @JsonKey(
    
    name: r'pricePerKgHalalas',
    required: true,
    includeIfNull: true,
  )


  final int? pricePerKgHalalas;



      /// The city, free text.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: false,
  )


  final String city;



      /// Its photos, in order.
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



      /// Delivery notes; null when none.
  @JsonKey(
    
    name: r'deliveryNotes',
    required: true,
    includeIfNull: true,
  )


  final String? deliveryNotes;



      /// Its status; `deleted` listings are never shown.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdminFeedListingStatus.unknownDefaultOpenApi,
  )


  final AdminFeedListingStatus status;



      /// When it expires (UTC).
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime expiresAt;



      /// Its `open` and `in_review` reports («مُبلّغ عنه» when above 0).
  @JsonKey(
    
    name: r'openReports',
    required: true,
    includeIfNull: false,
  )


  final int openReports;



      /// When an admin removed it (UTC); null unless removed.
  @JsonKey(
    
    name: r'removedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? removedAt;



      /// Why it was removed (§3.5); null unless removed.
  @JsonKey(
    
    name: r'removedReasonCode',
    required: true,
    includeIfNull: true,
  unknownEnumValue: AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum.unknownDefaultOpenApi,
  )


  final AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum? removedReasonCode;



      /// The note shown with the removal reason; null when none.
  @JsonKey(
    
    name: r'removedNote',
    required: true,
    includeIfNull: true,
  )


  final String? removedNote;



      /// When it was posted (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// When it last changed (UTC).
  @JsonKey(
    
    name: r'updatedAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime updatedAt;



      /// The seller, with their mobile number.
  @JsonKey(
    
    name: r'seller',
    required: true,
    includeIfNull: false,
  )


  final AdminFeedListingSellerDetailResponseDto seller;



      /// The staff member who removed it; null unless removed.
  @JsonKey(
    
    name: r'removedBy',
    required: true,
    includeIfNull: true,
  )


  final ModerationUserResponseDto? removedBy;



      /// Its newest 20 reports, conversation reports about it included.
  @JsonKey(
    
    name: r'reports',
    required: true,
    includeIfNull: false,
  )


  final List<PostReportResponseDto> reports;



      /// What may be done now: `restore` while removed, else `remove`.
  @JsonKey(
    
    name: r'allowedActions',
    required: true,
    includeIfNull: false,
  )


  final List<FeedPostAction> allowedActions;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminFeedListingDetailResponseDto &&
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
      other.images == images &&
      other.deliveryAvailable == deliveryAvailable &&
      other.deliveryNotes == deliveryNotes &&
      other.status == status &&
      other.expiresAt == expiresAt &&
      other.openReports == openReports &&
      other.removedAt == removedAt &&
      other.removedReasonCode == removedReasonCode &&
      other.removedNote == removedNote &&
      other.createdAt == createdAt &&
      other.updatedAt == updatedAt &&
      other.seller == seller &&
      other.removedBy == removedBy &&
      other.reports == reports &&
      other.allowedActions == allowedActions;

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
        images.hashCode +
        deliveryAvailable.hashCode +
        (deliveryNotes == null ? 0 : deliveryNotes.hashCode) +
        status.hashCode +
        expiresAt.hashCode +
        openReports.hashCode +
        (removedAt == null ? 0 : removedAt.hashCode) +
        (removedReasonCode == null ? 0 : removedReasonCode.hashCode) +
        (removedNote == null ? 0 : removedNote.hashCode) +
        createdAt.hashCode +
        updatedAt.hashCode +
        seller.hashCode +
        (removedBy == null ? 0 : removedBy.hashCode) +
        reports.hashCode +
        allowedActions.hashCode;

  factory AdminFeedListingDetailResponseDto.fromJson(Map<String, dynamic> json) => _$AdminFeedListingDetailResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminFeedListingDetailResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The unit (feed.md D-2); the client holds its labels.
enum AdminFeedListingDetailResponseDtoUnitEnum {
    /// The unit (feed.md D-2); the client holds its labels.
@JsonValue(r'bale')
bale(r'bale'),
    /// The unit (feed.md D-2); the client holds its labels.
@JsonValue(r'ton')
ton(r'ton'),
    /// The unit (feed.md D-2); the client holds its labels.
@JsonValue(r'kg')
kg(r'kg'),
    /// The unit (feed.md D-2); the client holds its labels.
@JsonValue(r'bag')
bag(r'bag'),
    /// The unit (feed.md D-2); the client holds its labels.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminFeedListingDetailResponseDtoUnitEnum(this.value);

final String value;

@override
String toString() => value;
}


/// Why it was removed (§3.5); null unless removed.
enum AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum {
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'prohibited_item')
prohibitedItem(r'prohibited_item'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'misleading')
misleading(r'misleading'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'offensive_content')
offensiveContent(r'offensive_content'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'fraud')
fraud(r'fraud'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'duplicate')
duplicate(r'duplicate'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'other')
other(r'other'),
    /// Why it was removed (§3.5); null unless removed.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdminFeedListingDetailResponseDtoRemovedReasonCodeEnum(this.value);

final String value;

@override
String toString() => value;
}


