//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_unit.dart';
import 'package:jazla_api/src/model/feed_location_response_dto.dart';
import 'package:jazla_api/src/model/feed_type_ref_response_dto.dart';
import 'package:jazla_api/src/model/feed_buy_request_status.dart';
import 'package:jazla_api/src/model/feed_buy_requester_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_buy_request_detail_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedBuyRequestDetailResponseDto {
  /// Returns a new [FeedBuyRequestDetailResponseDto] instance.
  FeedBuyRequestDetailResponseDto({

    required  this.id,

    required  this.type,

    required  this.quantity,

    required  this.unit,

    required  this.unitWeightKg,

    required  this.budgetHalalasPerUnit,

    required  this.city,

    required  this.location,

    required  this.distanceKm,

    required  this.neededBy,

    required  this.notes,

    required  this.status,

    required  this.expiresAt,

    required  this.responsesCount,

    required  this.requester,

    required  this.createdAt,

    required  this.isMine,

    required  this.canRespond,

    required  this.blockedByMe,

    required  this.blockedMe,
  });

      /// The request id.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The feed type.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  )


  final FeedTypeRefResponseDto type;



      /// How many units are wanted.
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final num quantity;



      /// The unit.
  @JsonKey(
    
    name: r'unit',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedUnit.unknownDefaultOpenApi,
  )


  final FeedUnit unit;



      /// One bale or bag in kg (D-2); null otherwise or when not given.
  @JsonKey(
    
    name: r'unitWeightKg',
    required: true,
    includeIfNull: true,
  )


  final num? unitWeightKg;



      /// The budget per unit in halalas; null when not given.
  @JsonKey(
    
    name: r'budgetHalalasPerUnit',
    required: true,
    includeIfNull: true,
  )


  final num? budgetHalalasPerUnit;



      /// The city.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: false,
  )


  final String city;



      /// Where it is needed, rounded to 2 decimals (D-5; exact for the owner); null when not given.
  @JsonKey(
    
    name: r'location',
    required: true,
    includeIfNull: true,
  )


  final FeedLocationResponseDto? location;



      /// Kilometres from `near` (exact point, 0.1 km); null without `near` or a location.
  @JsonKey(
    
    name: r'distanceKm',
    required: true,
    includeIfNull: true,
  )


  final num? distanceKm;



      /// The Riyadh day it is needed by; null when not given.
  @JsonKey(
    
    name: r'neededBy',
    required: true,
    includeIfNull: true,
  )


  final DateTime? neededBy;



      /// Notes for sellers; null when none.
  @JsonKey(
    
    name: r'notes',
    required: true,
    includeIfNull: true,
  )


  final String? notes;



      /// As of now (D-7): an open request past `expiresAt` reads `expired`. AR/EN labels in feed.md §2.3.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedBuyRequestStatus.unknownDefaultOpenApi,
  )


  final FeedBuyRequestStatus status;



      /// When it stops taking responses: the earlier of the end of `neededBy` (23:59:59 Riyadh) and `createdAt + buyRequestDays`.
  @JsonKey(
    
    name: r'expiresAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime expiresAt;



      /// How many distinct sellers responded («رد واحد» / «3 ردود»).
  @JsonKey(
    
    name: r'responsesCount',
    required: true,
    includeIfNull: false,
  )


  final num responsesCount;



      /// Who posted it (first name only, D-4).
  @JsonKey(
    
    name: r'requester',
    required: true,
    includeIfNull: false,
  )


  final FeedBuyRequesterResponseDto requester;



      /// When it was posted (UTC).
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// Whether the viewer posted it.
  @JsonKey(
    
    name: r'isMine',
    required: true,
    includeIfNull: false,
  )


  final bool isMine;



      /// Whether to show «أرسل عرضك»: the viewer is an approved seller, not the owner, the request is open, and neither side blocked the other.
  @JsonKey(
    
    name: r'canRespond',
    required: true,
    includeIfNull: false,
  )


  final bool canRespond;



      /// The viewer blocked the requester (chat); the client shows «إلغاء الحظر».
  @JsonKey(
    
    name: r'blockedByMe',
    required: true,
    includeIfNull: false,
  )


  final bool blockedByMe;



      /// The requester blocked the viewer (chat).
  @JsonKey(
    
    name: r'blockedMe',
    required: true,
    includeIfNull: false,
  )


  final bool blockedMe;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedBuyRequestDetailResponseDto &&
      other.id == id &&
      other.type == type &&
      other.quantity == quantity &&
      other.unit == unit &&
      other.unitWeightKg == unitWeightKg &&
      other.budgetHalalasPerUnit == budgetHalalasPerUnit &&
      other.city == city &&
      other.location == location &&
      other.distanceKm == distanceKm &&
      other.neededBy == neededBy &&
      other.notes == notes &&
      other.status == status &&
      other.expiresAt == expiresAt &&
      other.responsesCount == responsesCount &&
      other.requester == requester &&
      other.createdAt == createdAt &&
      other.isMine == isMine &&
      other.canRespond == canRespond &&
      other.blockedByMe == blockedByMe &&
      other.blockedMe == blockedMe;

    @override
    int get hashCode =>
        id.hashCode +
        type.hashCode +
        quantity.hashCode +
        unit.hashCode +
        (unitWeightKg == null ? 0 : unitWeightKg.hashCode) +
        (budgetHalalasPerUnit == null ? 0 : budgetHalalasPerUnit.hashCode) +
        city.hashCode +
        (location == null ? 0 : location.hashCode) +
        (distanceKm == null ? 0 : distanceKm.hashCode) +
        (neededBy == null ? 0 : neededBy.hashCode) +
        (notes == null ? 0 : notes.hashCode) +
        status.hashCode +
        expiresAt.hashCode +
        responsesCount.hashCode +
        requester.hashCode +
        createdAt.hashCode +
        isMine.hashCode +
        canRespond.hashCode +
        blockedByMe.hashCode +
        blockedMe.hashCode;

  factory FeedBuyRequestDetailResponseDto.fromJson(Map<String, dynamic> json) => _$FeedBuyRequestDetailResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedBuyRequestDetailResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

