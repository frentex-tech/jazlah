//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_unit.dart';
import 'package:jazla_api/src/model/feed_location_response_dto.dart';
import 'package:jazla_api/src/model/feed_type_ref_response_dto.dart';
import 'package:jazla_api/src/model/feed_buy_request_action.dart';
import 'package:jazla_api/src/model/feed_buy_request_status.dart';
import 'package:jazla_api/src/model/feed_buy_requester_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'my_feed_buy_request_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MyFeedBuyRequestResponseDto {
  /// Returns a new [MyFeedBuyRequestResponseDto] instance.
  MyFeedBuyRequestResponseDto({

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

    required  this.allowedActions,

    required  this.removedReasonCode,

    required  this.removedNote,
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



      /// The buttons to show, in this order: `edit`, `close` while open; none after.
  @JsonKey(
    
    name: r'allowedActions',
    required: true,
    includeIfNull: false,
  )


  final List<FeedBuyRequestAction> allowedActions;



      /// Why an admin removed it while `removed` (moderation.md §3.5: `prohibited_item`, `misleading`, `offensive_content`, `fraud`, `duplicate`, `other`); null otherwise.
  @JsonKey(
    
    name: r'removedReasonCode',
    required: true,
    includeIfNull: true,
  )


  final String? removedReasonCode;



      /// The admin’s note while `removed`; null otherwise.
  @JsonKey(
    
    name: r'removedNote',
    required: true,
    includeIfNull: true,
  )


  final String? removedNote;





    @override
    bool operator ==(Object other) => identical(this, other) || other is MyFeedBuyRequestResponseDto &&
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
      other.allowedActions == allowedActions &&
      other.removedReasonCode == removedReasonCode &&
      other.removedNote == removedNote;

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
        allowedActions.hashCode +
        (removedReasonCode == null ? 0 : removedReasonCode.hashCode) +
        (removedNote == null ? 0 : removedNote.hashCode);

  factory MyFeedBuyRequestResponseDto.fromJson(Map<String, dynamic> json) => _$MyFeedBuyRequestResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$MyFeedBuyRequestResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

