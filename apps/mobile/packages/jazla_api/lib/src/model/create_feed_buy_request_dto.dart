//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_unit.dart';
import 'package:jazla_api/src/model/feed_location_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_feed_buy_request_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateFeedBuyRequestDto {
  /// Returns a new [CreateFeedBuyRequestDto] instance.
  CreateFeedBuyRequestDto({

    required  this.typeId,

    required  this.quantity,

    required  this.unit,

     this.unitWeightKg,

     this.budgetHalalasPerUnit,

    required  this.city,

     this.location,

     this.neededBy,

     this.notes,
  });

      /// A visible feed type. Unknown: VALIDATION_FAILED on `typeId` (`isFeedType`); hidden: FEED_TYPE_HIDDEN.
  @JsonKey(
    
    name: r'typeId',
    required: true,
    includeIfNull: false,
  )


  final String typeId;



      /// How many units, 1 to 1000000.
          // minimum: 1
          // maximum: 1000000
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final num quantity;



      /// The unit: `bale`, `ton`, `kg` or `bag`.
  @JsonKey(
    
    name: r'unit',
    required: true,
    includeIfNull: false,
  unknownEnumValue: FeedUnit.unknownDefaultOpenApi,
  )


  final FeedUnit unit;



      /// The weight of one bale or bag in kg, 1 to 2000 (D-2). With `ton` or `kg`: VALIDATION_FAILED on `unitWeightKg` (`onlyForBaleOrBag`).
          // minimum: 1
          // maximum: 2000
  @JsonKey(
    
    name: r'unitWeightKg',
    required: false,
    includeIfNull: false,
  )


  final num? unitWeightKg;



      /// The budget per unit in halalas, 1 to 100000000.
          // minimum: 1
          // maximum: 100000000
  @JsonKey(
    
    name: r'budgetHalalasPerUnit',
    required: false,
    includeIfNull: false,
  )


  final num? budgetHalalasPerUnit;



      /// The city, 2 to 50 characters (free text, D-3).
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: false,
  )


  final String city;



      /// Where the feed is needed, inside Saudi Arabia. Only the owner sees it exactly; others see it rounded (D-5).
  @JsonKey(
    
    name: r'location',
    required: false,
    includeIfNull: false,
  )


  final FeedLocationDto? location;



      /// The Riyadh day it is needed by, `yyyy-MM-dd`, today to today + 60 days (VALIDATION_FAILED on `neededBy`, `withinHorizon`). The request expires at its end at the latest.
  @JsonKey(
    
    name: r'neededBy',
    required: false,
    includeIfNull: false,
  )


  final DateTime? neededBy;



      /// Notes for sellers, up to 500 characters; blank is none.
  @JsonKey(
    
    name: r'notes',
    required: false,
    includeIfNull: false,
  )


  final String? notes;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateFeedBuyRequestDto &&
      other.typeId == typeId &&
      other.quantity == quantity &&
      other.unit == unit &&
      other.unitWeightKg == unitWeightKg &&
      other.budgetHalalasPerUnit == budgetHalalasPerUnit &&
      other.city == city &&
      other.location == location &&
      other.neededBy == neededBy &&
      other.notes == notes;

    @override
    int get hashCode =>
        typeId.hashCode +
        quantity.hashCode +
        unit.hashCode +
        (unitWeightKg == null ? 0 : unitWeightKg.hashCode) +
        (budgetHalalasPerUnit == null ? 0 : budgetHalalasPerUnit.hashCode) +
        city.hashCode +
        (location == null ? 0 : location.hashCode) +
        (neededBy == null ? 0 : neededBy.hashCode) +
        (notes == null ? 0 : notes.hashCode);

  factory CreateFeedBuyRequestDto.fromJson(Map<String, dynamic> json) => _$CreateFeedBuyRequestDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateFeedBuyRequestDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

