//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_unit.dart';
import 'package:jazla_api/src/model/feed_location_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_feed_buy_request_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateFeedBuyRequestDto {
  /// Returns a new [UpdateFeedBuyRequestDto] instance.
  UpdateFeedBuyRequestDto({

     this.typeId,

     this.quantity,

     this.unit,

     this.unitWeightKg,

     this.budgetHalalasPerUnit,

     this.city,

     this.location,

     this.neededBy,

     this.notes,
  });

      /// A new visible feed type (FEED_TYPE_HIDDEN for a hidden one).
  @JsonKey(
    
    name: r'typeId',
    required: false,
    includeIfNull: false,
  )


  final String? typeId;



      /// How many units, 1 to 1000000.
          // minimum: 1
          // maximum: 1000000
  @JsonKey(
    
    name: r'quantity',
    required: false,
    includeIfNull: false,
  )


  final num? quantity;



      /// The unit: `bale`, `ton`, `kg` or `bag`.
  @JsonKey(
    
    name: r'unit',
    required: false,
    includeIfNull: false,
  unknownEnumValue: FeedUnit.unknownDefaultOpenApi,
  )


  final FeedUnit? unit;



      /// The weight of one bale or bag in kg, 1 to 2000; null removes it.
          // minimum: 1
          // maximum: 2000
  @JsonKey(
    
    name: r'unitWeightKg',
    required: false,
    includeIfNull: false,
  )


  final num? unitWeightKg;



      /// The budget per unit in halalas, 1 to 100000000; null removes it.
          // minimum: 1
          // maximum: 100000000
  @JsonKey(
    
    name: r'budgetHalalasPerUnit',
    required: false,
    includeIfNull: false,
  )


  final num? budgetHalalasPerUnit;



      /// The city, 2 to 50 characters.
  @JsonKey(
    
    name: r'city',
    required: false,
    includeIfNull: false,
  )


  final String? city;



      /// Where the feed is needed, inside Saudi Arabia; null removes it.
  @JsonKey(
    
    name: r'location',
    required: false,
    includeIfNull: false,
  )


  final FeedLocationDto? location;



      /// A new Riyadh day, today to today + 60 days (`withinHorizon`); null removes it. `expiresAt` is recomputed from it and the original `createdAt`.
  @JsonKey(
    
    name: r'neededBy',
    required: false,
    includeIfNull: false,
  )


  final DateTime? neededBy;



      /// Notes for sellers, up to 500 characters; null or blank removes them.
  @JsonKey(
    
    name: r'notes',
    required: false,
    includeIfNull: false,
  )


  final String? notes;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateFeedBuyRequestDto &&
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

  factory UpdateFeedBuyRequestDto.fromJson(Map<String, dynamic> json) => _$UpdateFeedBuyRequestDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateFeedBuyRequestDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

